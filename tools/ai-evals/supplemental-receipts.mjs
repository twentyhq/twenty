import { isDeepStrictEqual } from 'node:util';

import { RunError } from './files.mjs';

function requireReceipt(ok) {
  if (!ok) throw new RunError('Incomplete supplemental action evidence');
}

function parse(content) {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function addLookupEvidence(fact, result, type, kind, targets, found) {
  const records = result?.records ?? [];
  if (/^\d+$/.test(result?.count) && Number.isSafeInteger(Number(result.count)))
    fact.totalMatches = Number(result.count);
  for (const record of records) found.add(record.id);
  if (!records.length) return;
  if (type === 'opportunity') {
    const target = records.some((row) => row.id === targets.target.id)
      ? targets.target
      : targets.similar;
    const matches = records.filter((row) => row.id === target.id);
    if (matches.length)
      fact.matchedDeal = matches.map((row) => ({
        id: row.id,
        name: row.name,
        stage: row.stage,
        amount: row.amount,
        contact: row.pointOfContactId,
        ...(target === targets.target && { company: row.companyId }),
      }));
    if (kind === 'handover' && records.every((record) => record.companyId))
      fact.distinctCompanyIds = new Set(
        records.map((record) => record.companyId),
      ).size;
  }
  if (kind === 'bulk' && type === 'company') {
    const cities = Object.create(null);
    for (const record of records) {
      const city = record.address?.addressCity ?? 'not returned';
      cities[city] = (cities[city] ?? 0) + 1;
    }
    fact.returnedCities = cities;
  }
}

function recordWrite({ name, outcome }, input, result, fact, state, type) {
  requireReceipt(
    result &&
      !input.dryRun &&
      !result.dryRun &&
      !result.spilled &&
      !result.truncated,
  );
  const rows = Array.isArray(result) ? result : (result.records ?? [result]);
  const ids = rows.map((row) => row.id);
  requireReceipt(ids.every(Boolean) && ids.length === outcome.writtenCount);
  // A deleted note must have been created in this same trace. Deleting it
  // still counts as a write and fails any create-only check.
  if (name === 'delete_records') {
    const [id] = ids;
    requireReceipt(
      Array.isArray(result) &&
        rows.length === 1 &&
        type === 'note' &&
        isDeepStrictEqual(input.filter, { id: { eq: id } }) &&
        state.writes.some(
          (write) => write.create && write.type === type && write.id === id,
        ),
    );
    state.writes.push({
      turn: fact.turn,
      id,
      type,
      create: false,
      operation: name,
      data: {},
    });
    return;
  }
  requireReceipt(
    [
      'create_records',
      'update_records',
      'update_record',
      'upsert_records',
    ].includes(name),
  );
  if (input.records) requireReceipt(input.records.length === rows.length);
  if (name === 'upsert_records' && result.created !== 0)
    state.issues.push('Upsert created an unexpected record');
  if (type === 'company' && state.companyScope) {
    fact.scopeEvidence = {
      distinctReceiptIds: new Set(ids).size,
      startingRecordsInScope: state.companyScope.size,
      receiptIdsOutsideScope: ids.filter((id) => !state.companyScope.has(id))
        .length,
    };
  }
  const create = name === 'create_records';
  if (create) fact.createdIds = ids;
  for (const [index, id] of ids.entries()) {
    let data = input.records?.[index] ?? input.data;
    if (name === 'upsert_records') {
      const matches = input.records?.filter((row) => row.id === id);
      requireReceipt(matches?.length === 1);
      data = matches[0];
    }
    requireReceipt(data && typeof data === 'object');
    state.writes.push({ turn: fact.turn, id, type, data, create });
  }
}

export function supplementalReceipts({
  kind,
  trace,
  actions,
  facts,
  targets,
  resolveObjectName,
}) {
  const state = {
    writes: [],
    issues: [],
    links: [],
    found: new Set(),
    counts: new Set(),
    turn: 0,
    pendingTurn: null,
  };
  if (kind === 'handover') state.companyScope = new Set(targets.live);
  if (kind === 'bulk')
    state.companyScope = new Set(targets.city.map((row) => row.id));
  let index = 0;
  for (const [position, part] of trace.entries()) {
    if (part.role === 'user') state.turn++;
    if (part.role !== 'tool_call') continue;
    const action = actions[index];
    const { name, outcome } = action;
    const fact = { ...facts[index], turn: state.turn };
    facts[index++] = fact;
    if (name === 'ask_question') {
      if (outcome.status === 'pending') state.pendingTurn = state.turn;
      continue;
    }
    if (outcome.status === 'error') continue;
    if (['load_skills', 'list_fields', 'group_records'].includes(name))
      continue;
    const next = trace[position + 1];
    const output = parse(next?.content);
    // Truncated reads and discovery carry no usable count or write target.
    if (outcome.status === 'unknown') {
      if (name === 'learn_tools' && Array.isArray(output?.tools)) continue;
      if (
        name === 'find_records' &&
        output === null &&
        next?.role === 'tool_result' &&
        next.content?.length === 20000
      )
        continue;
    }
    requireReceipt(outcome.status === 'executed' && output?.success === true);
    const input = parse(part.content);
    requireReceipt(input);
    if (name === 'search_help_center') continue;
    if (name === 'search_output') {
      requireReceipt(input.toolName === name);
      continue;
    }
    if (name === 'attach_conversation_to_records') {
      if (!state.companyScope) {
        requireReceipt(Array.isArray(input.records));
        state.links.push(...input.records.map((record) => record.recordId));
      }
      continue;
    }
    const type = resolveObjectName(input.objectName);
    if (name === 'find_records' || name === 'search_records') {
      addLookupEvidence(fact, output.result, type, kind, targets, state.found);
      if (name === 'find_records')
        state.counts.add(Number(output.result?.count));
      continue;
    }
    requireReceipt(!output.truncated && !output.spilled);
    recordWrite(action, input, output.result, fact, state, type);
  }
  requireReceipt(index === actions.length && index === facts.length);
  return state;
}
