import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import {
  RunError,
  digest,
  exists,
  readLines,
  privateDir,
  readJson,
  writeJson,
  writeText,
} from './files.mjs';

const key = (id, rep) => JSON.stringify([id, rep]);
const lines = (items) =>
  items.map((item) => JSON.stringify(item) + '\n').join('');

// Each atomic file is the source of truth. JSONL, references and traces can be rebuilt after a crash.
export function openJournal(root, plan, shard) {
  const path = privateDir(root, 'attempts');
  const owners = plan.cases.filter((item) => item.shard === shard);
  const slots = owners.flatMap(({ safeId }) =>
    Array.from({ length: plan.reps }, (_, rep) => key(safeId, rep)),
  );
  const expected = new Set(slots);
  const results = new Map();
  const errors = [];
  let current;
  for (const name of readdirSync(path).sort()) {
    if (name.startsWith('.tmp-')) continue;
    const entry = readJson(path, name);
    const slot = key(entry.prompt_id, entry.rep);
    if (
      name !== entry.attempt_id + '.json' ||
      entry.hash !== plan.hash ||
      !expected.has(slot)
    )
      throw new RunError('Incompatible attempt');
    if (entry.row) {
      if (results.has(slot) || key(entry.row.prompt_id, entry.row.rep) !== slot)
        throw new RunError('Duplicate or mismatched score');
      results.set(slot, entry);
    } else if (entry.error) {
      if (
        entry.error.attempt_id !== entry.attempt_id ||
        key(entry.error.prompt_id, entry.error.rep) !== slot
      )
        throw new RunError('Mismatched error attempt');
      errors.push(entry.error);
    } else
      throw new RunError(
        'Uncertain attempt. Reconcile the private ledger before resuming.',
      );
  }
  const spare = plan.maxAttempts - plan.cases.length * plan.reps;
  const allowance =
    slots.length +
    Math.floor(spare / plan.shards) +
    Number(shard <= spare % plan.shards);
  const save = (entry) => writeJson(path, entry.attempt_id + '.json', entry);
  return {
    get completed() {
      return results.size;
    },
    get missing() {
      return slots.length - results.size;
    },
    get failed() {
      return errors.length;
    },
    checkBudget() {
      if (errors.length + slots.length > allowance)
        throw new RunError('Shard attempt budget exceeded');
    },
    begin(prompt_id, rep) {
      const slot = key(prompt_id, rep);
      if (!expected.has(slot) || results.has(slot) || current)
        throw new RunError('Attempt already started or outside plan');
      this.checkBudget();
      current = {
        hash: plan.hash,
        prompt_id,
        rep,
        attempt_id: randomUUID(),
        startMs: Date.now(),
      };
      save(current);
    },
    success(row, run) {
      const entry = {
        ...current,
        row: {
          ...row,
          attemptClock: { startMs: current.startMs, endMs: Date.now() },
        },
        trace: run.transcript,
        output: run.output,
      };
      save(entry);
      results.set(key(row.prompt_id, row.rep), entry);
      current = null;
    },
    failure(error) {
      if (!current) throw new RunError('No active attempt');
      const record = { ...error, attempt_id: current.attempt_id };
      save({ ...current, error: record });
      errors.push(record);
      current = null;
    },
    project() {
      const rows = [];
      const evidence = [];
      const variant = plan.variant;
      for (const slot of slots) {
        if (!results.has(slot)) continue;
        const { row, trace, output } = results.get(slot);
        if (!Array.isArray(trace) || typeof output !== 'string')
          throw new RunError('Incomplete staged result');
        rows.push(row);
        evidence.push(
          digest([
            row.prompt_id,
            row.rep,
            trace,
            variant === 'baseline' && row.rep === 0 ? output : null,
          ]),
        );
      }
      const receipt = {
        hash: plan.hash,
        shard,
        evidenceDigest: digest(evidence),
        resultsDigest: digest(rows),
        errorsDigest: digest(errors),
      };
      if (
        exists(root, 'complete.json') &&
        (this.missing ||
          digest(readJson(root, 'complete.json')) !== digest(receipt))
      ) {
        throw new RunError('Completed shard ledger changed');
      }
      // A partial recovery may add rows, but must never erase previous charges or scores.
      for (const [file, entries] of [
        ['results.jsonl', rows],
        ['errors.jsonl', errors],
      ]) {
        const path = variant + '/' + file;
        if (!exists(root, path)) continue;
        const remaining = new Set(entries.map(digest));
        for (const prior of readLines(root, path)) {
          if (!remaining.delete(digest(prior)))
            throw new RunError('Missing or conflicting checkpoint');
        }
      }
      for (const { row, trace, output } of results.values()) {
        writeJson(
          root,
          variant + '/traces/' + row.prompt_id + '_rep' + row.rep + '.json',
          trace,
        );
        if (variant === 'baseline' && row.rep === 0)
          writeText(root, 'baseline/ref/' + row.prompt_id, output);
      }
      writeText(root, variant + '/results.jsonl', lines(rows));
      writeText(root, variant + '/errors.jsonl', lines(errors));
      if (!this.missing && !exists(root, 'complete.json'))
        writeJson(root, 'complete.json', receipt);
    },
  };
}
