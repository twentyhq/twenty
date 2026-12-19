import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const runner = fileURLToPath(new URL('../synthetic.mjs', import.meta.url));
test('serial hooks preserve grading, references, traces, and resume', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'serial-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const run = (...args) =>
    spawnSync(
      process.execPath,
      [runner, '--flow', dir, '--reps', '2', '--model', 'fake', ...args],
      { encoding: 'utf8' },
    );
  assert.equal(run().status, 2);
  const first = run('--approve-harness');
  assert.equal(first.status, 0, first.stderr);
  const path = join(dir, 'baseline', 'results.jsonl');
  const body = readFileSync(path, 'utf8');
  const rows = body
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
  assert.equal(rows.length, 122);
  assert.deepEqual(
    rows.slice(0, 6).map((row) => row.grade.pass),
    [1, 1, null, null, 0, 0],
  );
  assert.ok(rows.every((row) => row.grade.checks === 1));
  assert.equal(rows[0].meta.original_id, 'synthetic/0');
  assert.equal(
    readFileSync(join(dir, 'baseline', 'ref', rows[0].prompt_id), 'utf8'),
    '1',
  );
  assert.equal(
    JSON.parse(
      readFileSync(
        join(dir, 'baseline', 'traces', rows[0].prompt_id + '_rep1.json'),
      ),
    )[2].content,
    '1',
  );
  writeFileSync(path, body.slice(0, body.trimEnd().lastIndexOf('\n') + 1));
  const resumed = run();
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.match(resumed.stderr, /1 of 122/);
  assert.equal(readFileSync(path, 'utf8').trim().split('\n').length, 122);
  assert.equal(run('--variant', 'shard1').status, 2);
});
