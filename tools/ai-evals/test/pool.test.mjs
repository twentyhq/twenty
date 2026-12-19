import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { runPool } from '../pool.mjs';
test('concurrency stays bounded and each group starts once', async () => {
  let active = 0,
    peak = 0;
  const seen = [];
  await runPool(
    [1, 2, 3, 4],
    2,
    async (shard) => {
      seen.push(shard);
      active++;
      peak = Math.max(peak, active);
      await sleep(5);
      active--;
    },
    new AbortController().signal,
  );
  assert.equal(peak, 2);
  assert.deepEqual(seen, [1, 2, 3, 4]);
});
for (const event of ['abort', 'error']) {
  test(event + ' stops dispatch and waits for active jobs', async () => {
    const controller = new AbortController();
    const seen = [];
    await assert.rejects(
      runPool(
        [1, 2, 3, 4],
        2,
        async (shard) => {
          if (shard === 1) {
            await sleep(5);
            if (event === 'abort') controller.abort();
            else throw new Error('failure');
          }
          await sleep(20);
          seen.push(shard);
        },
        controller.signal,
      ),
    );
    assert.deepEqual(seen.sort(), event === 'abort' ? [1, 2] : [2]);
  });
}
