import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { closeSync, openSync } from 'node:fs';
import { join } from 'node:path';

import {
  RunError,
  exists,
  privateDir,
  readJson,
  withLock,
  writeJson,
} from './files.mjs';
import { openJournal } from './journal.mjs';
import { repoDir, workerPath } from './prepare.mjs';
import { openSandbox } from './sandbox.mjs';

async function childProcess({ runDir, plan, shard, signal, workDir, env }) {
  signal.throwIfAborted();
  const log = openSync(join(workDir, 'runner.log'), 'wx', 0o600);
  try {
    const child = spawn(
      process.execPath,
      [workerPath, runDir, shard + '/' + plan.shards, plan.hash],
      { cwd: repoDir, env, stdio: ['ignore', log, log] },
    );
    let killTimer;
    const stop = () => {
      child.kill('SIGTERM');
      killTimer = setTimeout(() => child.kill('SIGKILL'), 5000);
    };
    signal.addEventListener('abort', stop, { once: true });
    try {
      const [code] = await once(child, 'close');
      signal.throwIfAborted();
      return code;
    } finally {
      signal.removeEventListener('abort', stop);
      clearTimeout(killTimer);
    }
  } finally {
    closeSync(log);
  }
}

export async function runShard({
  runDir,
  plan,
  shard,
  serverDir,
  harness,
  signal,
  retryErrors = false,
}) {
  return withLock(runDir, 'shard-' + shard, async () => {
    signal.throwIfAborted();
    const root = privateDir(runDir, 'shards', shard);
    if (exists(root, 'identity.json')) {
      const identity = readJson(root, 'identity.json');
      if (identity.hash !== plan.hash || identity.shard !== shard)
        throw new RunError('Wrong shard identity');
    } else {
      if (exists(root, 'attempts') || exists(root, plan.variant))
        throw new RunError('Unidentified shard');
      writeJson(root, 'identity.json', { hash: plan.hash, shard });
    }
    const journal = openJournal(root, plan, shard);
    journal.project();
    if (!journal.missing) return;
    if (journal.failed && !retryErrors)
      throw new RunError('Manual retry required');
    journal.checkBudget();
    writeJson(root, '_state.json', {
      harness_sha: plan.harnessSha,
      harness_paths: harness.paths,
    });
    const workDir = privateDir(root, 'logs', randomUUID());
    const sandbox = plan.synthetic
      ? null
      : await openSandbox({ runDir, config: { serverDir }, workDir, signal });
    let code;
    try {
      const clock = exists(root, 'clock.json')
        ? readJson(root, 'clock.json')
        : { startMs: Date.now() };
      writeJson(root, 'clock.json', { startMs: clock.startMs });
      code = await childProcess({
        runDir,
        plan,
        shard,
        signal,
        workDir,
        env: sandbox?.env ?? { PATH: process.env.PATH, TZ: 'UTC' },
      });
      writeJson(root, 'clock.json', {
        startMs: clock.startMs,
        endMs: Date.now(),
      });
    } finally {
      await sandbox?.close();
    }
    const saved = openJournal(root, plan, shard);
    saved.project();
    if (code !== 0 || saved.missing) throw new RunError('Incomplete shard');
  });
}
