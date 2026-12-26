import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

import { exists, readJson, readLines, writeText } from '../files.mjs';
import { repoDir } from '../prepare.mjs';

function fixture(t) {
  const parent = mkdtempSync(join(tmpdir(), 'portable-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  function invoke(expected, ...args) {
    const child = spawnSync(
      process.execPath,
      ['tools/ai-evals/cli.mjs', ...args],
      {
        cwd: repoDir,
        env: { PATH: process.env.PATH, TZ: 'UTC' },
        encoding: 'utf8',
        timeout: 90_000,
      },
    );
    assert.equal(child.status, expected, child.error?.message ?? child.stderr);
    assert.doesNotMatch(
      child.stdout + child.stderr,
      /Synthetic counter|synthetic-\d+|synthetic\/0/,
    );
    if (expected === 0) return JSON.parse(child.stdout);
  }
  const cli = (...args) => invoke(0, ...args);
  function plan(name, shards, reps) {
    const dir = join(parent, name);
    cli('prepare', '--out', dir, '--synthetic');
    const summary = cli(
      'plan',
      '--run',
      dir,
      '--shards',
      String(shards),
      '--reps',
      String(reps),
    );
    assert.equal(summary.planned, 61 * reps);
    return dir;
  }
  return { parent, plan, cli, invoke };
}

function finish({ invoke, cli }, dir) {
  const merge = cli('merge', '--run', dir);
  assert.equal(merge.completed, 183);
  assert.equal(merge.pending, 45);
  invoke(1, 'report', '--run', dir, '--public');
  assert.equal(exists(dir, 'public/summary.json'), false);
  const items = readLines(dir, 'blind/requests.jsonl');
  assert.equal(items.length, 45);
  const grades = items.map(({ id, answer }) =>
    JSON.stringify({ id, rubric: Number(answer === '1') }),
  );
  writeText(dir, 'fake-grades.jsonl', grades.reverse().join('\n') + '\n');
  cli('finalize', '--run', dir, '--grades', join(dir, 'fake-grades.jsonl'));
  const published = cli('report', '--run', dir, '--public');
  assert.equal(published.synthetic, true);
  assert.equal(published.passed, 180);
  assert.equal(published.platformErrors, 3);
  assert.deepEqual(published, readJson(dir, 'public/summary.json'));
  return readLines(dir, 'merged/baseline/results.jsonl').map(
    ({ latency_s, attemptClock, ...row }) => {
      assert.ok(Number.isSafeInteger(attemptClock.startMs));
      assert.ok(attemptClock.endMs >= attemptClock.startMs);
      return row;
    },
  );
}

test('repeated serial, concurrent and disconnected runs give the same normalized result', (t) => {
  const ctx = fixture(t);
  const { plan, cli, invoke, parent } = ctx;
  let reference;
  for (const jobs of [1, 2, 4]) {
    const dir = plan('workers-' + jobs, jobs === 1 ? 1 : 4, 3);
    cli('run', '--run', dir, '--jobs', String(jobs));
    const rows = finish(ctx, dir);
    if (reference) assert.deepEqual(rows, reference);
    else reference = rows;
  }
  const collector = plan('collector', 4, 3);
  for (const shard of [4, 2, 1, 3]) {
    const machine = join(parent, 'machine-' + shard);
    mkdirSync(machine, { mode: 0o700 });
    for (const input of ['inputs', 'plan.json'])
      cpSync(join(collector, input), join(machine, input), { recursive: true });
    const command = ['run', '--run', machine, '--shard', shard + '/4'];
    cli(...command);
    const path = 'shards/' + shard;
    const complete = readJson(machine, path, 'complete.json');
    cli(...command);
    assert.deepEqual(readJson(machine, path, 'complete.json'), complete);
    cpSync(join(machine, path), join(collector, path), { recursive: true });
    if (shard === 1) invoke(1, 'merge', '--run', collector);
  }
  assert.deepEqual(finish(ctx, collector), reference);
});

test('reject invalid or changed plans before executing any group', (t) => {
  const { invoke, plan } = fixture(t);
  const dir = plan('refusal', 4, 1);
  invoke(2, 'plan', '--run', dir, '--shards', '2');
  for (const options of [
    ['--shard', '1/3'],
    ['--jobs', '0'],
    ['--jobs', '5'],
    ['--jobs', '2', '--shard', '1/4'],
  ]) {
    invoke(2, 'run', '--run', dir, ...options);
  }
  writeText(dir, 'inputs/cases.json', '[]');
  invoke(2, 'run', '--run', dir);
  assert.equal(exists(dir, 'shards'), false);
});

test('private run data cannot be written into the checkout', (t) => {
  const { invoke } = fixture(t);
  invoke(
    2,
    'prepare',
    '--synthetic',
    '--out',
    join(repoDir, 'tools', 'ai-evals', 'test'),
  );
});
