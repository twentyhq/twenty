import { randomInt, randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';

import { matchesServedModel } from '../../.claude/hillclimb/_shared/harness.mjs';

import {
  supplementalRubric,
  verifySupplementalCase,
} from './judgment-replay.mjs';
import { blindActions } from './blind-actions.mjs';
import {
  RunError,
  digest,
  exists,
  privateDir,
  readJson,
  readLines,
  readText,
  withLock,
  writeJson,
  writeText,
} from './files.mjs';

export const jsonLines = (rows) =>
  rows.map((row) => JSON.stringify(row) + '\n').join('');
const key = (id, rep) => JSON.stringify([id, rep]);
const isBit = (value) => value === 0 || value === 1;

function validGrade(row, hasRubric) {
  const grade = row.grade;
  if (
    row.status !== 'ok' ||
    !isBit(row.platform_error) ||
    !isBit(grade?.behavior) ||
    !(grade.checks === null || isBit(grade.checks))
  )
    return false;
  if (row.platform_error) {
    return (
      grade.pass === 0 &&
      grade.behavior === 0 &&
      grade.rubric === (hasRubric ? 0 : null)
    );
  }
  return (
    grade.rubric === null &&
    (hasRubric ? grade.pass === null : isBit(grade.pass))
  );
}

function collect(runDir, plan) {
  const cases = new Map(plan.cases.map((entry) => [entry.safeId, entry]));
  const results = new Map();
  const errors = new Map();
  const models = new Set();
  const receipts = new Map();
  const issues = [];
  const expected = new Set(
    Array.from({ length: plan.shards }, (_, index) => String(index + 1)),
  );
  for (const name of readdirSync(privateDir(runDir, 'shards'))) {
    if (!expected.has(name)) issues.push({ problem: 'unexpected shard', name });
  }
  for (const number of expected) {
    const shard = Number(number);
    const directory = 'shards/' + number;
    const source = directory + '/' + plan.variant;
    const assigned = ({ prompt_id, rep }) =>
      cases.get(prompt_id)?.shard === shard &&
      Number.isInteger(rep) &&
      rep >= 0 &&
      rep < plan.reps;
    try {
      const complete = readJson(runDir, directory, 'complete.json');
      const rows = readLines(runDir, source, 'results.jsonl');
      const attempts = exists(runDir, source, 'errors.jsonl')
        ? readLines(runDir, source, 'errors.jsonl')
        : [];
      if (
        complete.hash !== plan.hash ||
        complete.shard !== shard ||
        complete.resultsDigest !== digest(rows) ||
        complete.errorsDigest !== digest(attempts)
      ) {
        issues.push({ problem: 'mismatched shard manifest', shard });
        continue;
      }
      receipts.set(shard, complete.evidenceDigest);
      for (const row of rows) {
        const { prompt_id, rep } = row;
        const entry = cases.get(prompt_id);
        const identity = { shard, prompt_id, rep };
        const model = row.served_model_id ?? row.model;
        const slot = key(prompt_id, rep);
        if (
          !assigned(row) ||
          String(row.meta?.original_id ?? prompt_id) !== entry.id
        ) {
          issues.push({ problem: 'unexpected result', ...identity });
        } else if (results.has(slot)) {
          issues.push({ problem: 'duplicate result', ...identity });
        } else if (!validGrade(row, entry.hasRubric)) {
          issues.push({ problem: 'invalid automated grade', ...identity });
        } else if (
          (!model && !row.platform_error) ||
          (row.model && row.model !== model)
        ) {
          issues.push({ problem: 'missing or conflicting model', ...identity });
        } else {
          if (model) models.add(model);
          results.set(slot, row);
        }
      }
      for (const attempt of attempts) {
        const id = attempt.attempt_id;
        if (
          !assigned(attempt) ||
          typeof id !== 'string' ||
          !id ||
          (errors.has(id) && digest(errors.get(id)) !== digest(attempt))
        ) {
          issues.push({ problem: 'invalid or conflicting attempt', shard });
        } else {
          errors.set(id, attempt);
        }
      }
    } catch {
      issues.push({ problem: 'missing or unreadable shard', shard });
    }
  }

  const [served] = models;
  if (models.size > 1 || (served && !matchesServedModel(plan.model, served))) {
    issues.push({ problem: 'served model drift' });
  }

  const rows = [];
  for (const { safeId, shard } of plan.cases) {
    for (let rep = 0; rep < plan.reps; rep++) {
      const row = results.get(key(safeId, rep));
      if (row) rows.push(row);
      else
        issues.push({
          problem: 'missing result',
          shard,
          prompt_id: safeId,
          rep,
        });
    }
  }
  if (rows.length + errors.size > plan.maxAttempts)
    issues.push({ problem: 'attempt budget exceeded' });
  if (issues.length) refuse(runDir, plan, issues);
  return { rows, errors: [...errors.values()], receipts };
}

function refuse(runDir, plan, issues) {
  writeJson(runDir, 'repair.json', { hash: plan.hash, issues });
  throw new RunError(
    'Merge refused. See private repair.json for affected shards.',
  );
}

function blindRequest(input, trace) {
  // A trace can also contain setup turns, reasoning, full CRM records and server errors.
  const start = trace.findLastIndex((part) => part.role === 'user');
  if (start < 0) throw new RunError('Missing scored turn');
  const scored = trace.slice(start + 1);
  const answer = scored
    .filter((part) => part.role === 'assistant' && part.content)
    .map((part) => part.content)
    .join('\n\n');
  return {
    id: randomUUID(),
    prompt: input.prompt,
    rubric: input.rubric,
    answer,
    actions: blindActions(scored),
  };
}

export async function merge({ runDir, plan }) {
  return withLock(runDir, 'publish', async () => {
    const { rows, errors, receipts } = collect(runDir, plan);
    const resultsDigest = digest(rows);
    const errorsDigest = digest(errors);
    const marker = 'merged/ready.json';
    const previous = exists(runDir, marker) && readJson(runDir, marker);
    const evidence = new Map(
      Array.from(receipts.keys(), (shard) => [shard, []]),
    );
    const evidenceDigest = digest([...receipts]);
    if (
      previous &&
      (previous.hash !== plan.hash ||
        previous.resultsDigest !== resultsDigest ||
        previous.errorsDigest !== errorsDigest ||
        previous.evidenceDigest !== evidenceDigest)
    ) {
      throw new RunError('Cannot replace previously merged results.');
    }
    const destination = 'merged/' + plan.variant;
    const suite = new Map(
      readJson(runDir, 'inputs/cases.json').map((input) => [
        String(input.id),
        input,
      ]),
    );
    const requests = [];
    const mapping = [];
    const issues = [];
    const cases = new Map(plan.cases.map((entry) => [entry.safeId, entry]));
    for (const { prompt_id, rep, grade, platform_error } of rows) {
      const { id, shard } = cases.get(prompt_id);
      const source = 'shards/' + shard + '/' + plan.variant;
      const tracePath = 'traces/' + prompt_id + '_rep' + rep + '.json';
      const reference = 'ref/' + prompt_id;
      try {
        const trace = readJson(runDir, source, tracePath);
        if (!Array.isArray(trace)) throw new RunError('Invalid transcript');
        const output =
          plan.variant === 'baseline' && rep === 0
            ? readText(runDir, source, reference)
            : null;
        evidence.get(shard).push(digest([prompt_id, rep, trace, output]));
        if (previous) continue;
        writeJson(runDir, destination + '/' + tracePath, trace);
        if (output !== null)
          writeText(runDir, destination + '/' + reference, output);
        const input = suite.get(id);
        const supplemental = !platform_error && verifySupplementalCase(input);
        if (grade.pass === null || supplemental) {
          const rubric = supplemental ? supplementalRubric(id) : input.rubric;
          if (!rubric || typeof input.prompt !== 'string')
            throw new RunError('Missing rubric input');
          const request = blindRequest({ ...input, rubric }, trace);
          requests.push(request);
          mapping.push({ id: request.id, prompt_id, rep });
        }
      } catch {
        issues.push({
          problem: 'missing or invalid trace, reference or rubric',
          shard,
          prompt_id,
          rep,
        });
      }
    }
    for (const [shard, hashes] of evidence) {
      if (digest(hashes) !== receipts.get(shard)) {
        issues.push({ problem: 'evidence digest mismatch', shard });
      }
    }
    if (issues.length) refuse(runDir, plan, issues);
    if (previous) return previous;

    for (let index = requests.length - 1; index > 0; index--) {
      const other = randomInt(index + 1);
      [requests[index], requests[other]] = [requests[other], requests[index]];
    }
    writeText(runDir, 'blind/requests.jsonl', jsonLines(requests));
    writeJson(runDir, 'blind/map.json', mapping);
    writeText(runDir, destination + '/errors.jsonl', jsonLines(errors));
    writeText(runDir, destination + '/results.jsonl', jsonLines(rows));
    // Keep an immutable source so a crash after the grade join cannot strand the run.
    writeText(runDir, 'merged/automated.jsonl', jsonLines(rows));
    const ready = {
      hash: plan.hash,
      resultsDigest,
      errorsDigest,
      evidenceDigest,
      mappingDigest: digest(mapping),
      requestsDigest: digest(requests),
      completed: rows.length,
      pending: requests.length,
    };
    writeJson(runDir, marker, ready);
    return ready;
  });
}
