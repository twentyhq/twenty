import assert from 'node:assert/strict';
import { readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readJson, writeJson, readLines, readText } from '../files.mjs';
import { openJournal } from '../journal.mjs';

function fixture(t, budget = 3) {
  const root = mkdtempSync(join(tmpdir(), 'journal-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const plan = {
    hash: 'abc',
    cases: [{ safeId: 'a', shard: 1 }],
    variant: 'baseline',
    reps: 2,
    shards: 1,
    maxAttempts: budget,
  };
  return { root, open: () => openJournal(root, plan, 1) };
}

test('rebuild after a committed score with missing trace and keep first reference', (t) => {
  const { root, open } = fixture(t);
  const first = open();
  first.begin('a', 0);
  first.success(
    { prompt_id: 'a', rep: 0, grade: { pass: 0 } },
    { transcript: [], output: 'zero' },
  );
  const restart = open();
  assert.throws(() => restart.begin('a', 0));
  restart.begin('a', 1);
  restart.success(
    { prompt_id: 'a', rep: 1, grade: { pass: null } },
    { transcript: [], output: 'one' },
  );
  restart.project();
  assert.equal(readText(root, 'baseline/ref/a'), 'zero');
  assert.equal(readLines(root, 'baseline/results.jsonl').length, 2);
  assert.equal(open().missing, 0);
});
test('refuse unreconciled attempts even if no result exists', (t) => {
  const { open } = fixture(t);
  open().begin('a', 0);
  assert.throws(open, /Uncertain/);
});
test('a failed attempt stays accounted against the budget', (t) => {
  const { open, root } = fixture(t, 2);
  const prior = open();
  prior.begin('a', 0);
  prior.failure({ prompt_id: 'a', rep: 0, usage: { input_tokens: 100 } });
  const restart = open();
  restart.project();
  assert.equal(
    readLines(root, 'baseline/errors.jsonl')[0].usage.input_tokens,
    100,
  );
  assert.throws(() => restart.begin('a', 0), /budget/);
});

test('resuming a completed shard cannot bless edited evidence', (t) => {
  const { root, open } = fixture(t);
  const writer = open();
  for (const rep of [0, 1]) {
    writer.begin('a', rep);
    writer.success(
      { prompt_id: 'a', rep },
      { transcript: [], output: 'untouched' },
    );
  }
  writer.project();
  const receipt = readText(root, 'complete.json');
  open().project();
  const path = join(root, 'attempts');
  const file = readdirSync(path)[0];
  const entry = readJson(path, file);
  writeJson(path, file, { ...entry, trace: [{ content: 'altered' }] });
  assert.throws(() => open().project(), /ledger changed/);
  assert.equal(readText(root, 'complete.json'), receipt);
});

test('missing failed attempts cannot erase retry usage', (t) => {
  const { root, open } = fixture(t);
  const writer = open();
  writer.begin('a', 0);
  writer.failure({ prompt_id: 'a', rep: 0 });
  writer.project();
  const path = join(root, 'attempts');
  rmSync(join(path, readdirSync(path)[0]));
  assert.throws(() => open().project(), /checkpoint/);
});
