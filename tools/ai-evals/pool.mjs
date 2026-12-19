import { freemem, totalmem, availableParallelism, tmpdir } from 'node:os';
import { statfsSync } from 'node:fs';
import { RunError } from './files.mjs';
import { positiveInteger, shardNumber } from './plan.mjs';
import { verifyEnvironment } from './prepare.mjs';
import { runShard } from './shard.mjs';

export function checkCapacity(jobs) {
  const available = process.availableMemory?.() ?? freemem();
  const disk = statfsSync(tmpdir());
  const gibibyte = 1024 ** 3;
  // The HTTP server and consumer alone take about 1.4 GiB in local smoke tests.
  if (
    jobs > availableParallelism() ||
    totalmem() < jobs * 2 * gibibyte ||
    available < jobs * gibibyte ||
    disk.bavail * disk.bsize < jobs * gibibyte
  )
    throw new RunError('Insufficient capacity for requested concurrency');
}

export async function runPool(queue, jobs, execute, signal) {
  let index = 0;
  let failure;
  async function next() {
    while (!signal.aborted && !failure && index < queue.length) {
      const shard = queue[index++];
      try {
        await execute(shard);
      } catch (error) {
        failure ??= error;
      }
    }
  }
  await Promise.all(Array.from({ length: jobs }, next));
  signal.throwIfAborted();
  if (failure) throw failure;
}

export async function run({
  runDir,
  plan,
  serverDir,
  selection,
  jobs,
  signal,
  retryErrors,
  onStart,
}) {
  if (jobs !== undefined && selection !== undefined)
    throw new RunError('Choose either --shard or --jobs');
  const concurrency = positiveInteger(jobs ?? 1, 'jobs');
  if (concurrency > plan.shards || concurrency > plan.maxJobs)
    throw new RunError('Excessive concurrency');
  const queue =
    selection === undefined
      ? Array.from({ length: plan.shards }, (_, i) => i + 1)
      : [shardNumber(selection, plan.shards)];
  if (!plan.synthetic) {
    if (!process.env.OPENAI_API_KEY)
      throw new RunError('Missing model credential');
    checkCapacity(concurrency);
  }
  const harness = verifyEnvironment(plan, runDir, serverDir);
  onStart?.();
  await runPool(
    queue,
    concurrency,
    (shard) =>
      runShard({
        runDir,
        plan,
        shard,
        serverDir,
        harness,
        signal,
        retryErrors,
      }),
    signal,
  );
}
