import {
  RunError,
  digest,
  exists,
  readJson,
  withLock,
  writeJson,
} from './files.mjs';
import { pathSafeId } from '../../.claude/hillclimb/_shared/harness.mjs';

export function positiveInteger(value, name) {
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value)))
    throw new RunError('Expected a positive integer for ' + name);
  return Number(value);
}

export function shardNumber(value, count) {
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value);
  if (!match || Number(match[2]) !== count || Number(match[1]) > count)
    throw new RunError('Invalid shard selection');
  return Number(match[1]);
}

export function describeCases(inputs) {
  const seen = new Set();
  if (!Array.isArray(inputs) || !inputs.length)
    throw new RunError('Empty suite');
  return inputs
    .map((input) => {
      if (
        typeof input.id !== 'string' ||
        !input.id.trim() ||
        typeof input.prompt !== 'string'
      )
        throw new RunError('Invalid case');
      const safeId = pathSafeId(input.id);
      // References have optional suffixes in the serial reader.
      if (safeId === '.' || safeId === '..' || seen.has(safeId.toLowerCase()))
        throw new RunError('Unsafe or duplicate case ID');
      seen.add(safeId.toLowerCase());
      if (input.rubric != null && typeof input.rubric !== 'string')
        throw new RunError('Invalid rubric type');
      return { id: input.id, safeId, hasRubric: Boolean(input.rubric) };
    })
    .map((item) => {
      if (
        seen.has(item.safeId.toLowerCase() + '.txt') ||
        seen.has(item.safeId.toLowerCase() + '.html') ||
        seen.has(item.safeId.toLowerCase() + '.json')
      )
        throw new RunError('Ambiguous reference file');
      return item;
    });
}

export function assignCases(inputs, shards) {
  const cases = describeCases(inputs);
  if (!Number.isSafeInteger(shards) || shards < 1 || shards > cases.length)
    throw new RunError('Invalid number of shards');
  // IDs are ASCII after pathSafeId. Sorting a copy preserves source order for execution.
  const sorted = cases.map((item) => item.safeId).sort();
  const owners = new Map(sorted.map((id, index) => [id, 1 + (index % shards)]));
  return cases.map((item) => ({ ...item, shard: owners.get(item.safeId) }));
}

export function makePlan(metadata, inputs, shards, reps) {
  if (
    inputs.length !== metadata.caseCount ||
    digest(inputs) !== metadata.suiteSha
  )
    throw new RunError('Suite identity mismatch');
  const cases = assignCases(inputs, shards);
  if (
    !Number.isSafeInteger(reps) ||
    reps < 1 ||
    !Number.isSafeInteger(reps * cases.length) ||
    reps * cases.length > metadata.maxAttempts
  )
    throw new RunError('Attempt budget exceeded');
  if (!/^(baseline|v[1-9]\d*)$/.test(metadata.variant))
    throw new RunError('Invalid variant');
  const plan = { ...metadata, version: 1, shards, reps, cases };
  return { ...plan, hash: digest(plan) };
}

function fromInputs(runDir, shards, reps) {
  return makePlan(
    readJson(runDir, 'inputs/metadata.json'),
    readJson(runDir, 'inputs/cases.json'),
    shards,
    reps,
  );
}

export async function planRun(runDir, shards, reps) {
  return withLock(runDir, 'plan', () => {
    const plan = fromInputs(runDir, shards, reps);
    if (exists(runDir, 'plan.json')) {
      if (digest(plan) !== digest(readJson(runDir, 'plan.json')))
        throw new RunError('Use a new run directory to change the plan');
    } else writeJson(runDir, 'plan.json', plan);
    return plan;
  });
}

export function loadPlan(runDir) {
  const plan = readJson(runDir, 'plan.json');
  if (digest(plan) !== digest(fromInputs(runDir, plan.shards, plan.reps)))
    throw new RunError('Run plan changed');
  return plan;
}
