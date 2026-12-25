import { blindActions } from './blind-actions.mjs';
import {
  digest,
  exists,
  readJson,
  readLines,
  readText,
  RunError,
} from './files.mjs';

function check(value) {
  if (!value) throw new RunError('Unverified saved evidence');
}
function parse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

// An optional private sidecar comes from the original run log, never from
// the response, a prior grade, the wall clock or a file modification time.
export function recordedClock(planHash, dir, shards) {
  const root = process.env.ASK_AI_SAVED_CLOCKS;
  let span;
  if (root) {
    check(exists(root, 'clocks.json'));
    span = readJson(root, 'clocks.json')[planHash];
  } else {
    if (!dir || !shards) return null;
    const clocks = Array.from(
      { length: shards },
      (_, i) => 'shards/' + (i + 1) + '/clock.json',
    );
    if (!clocks.every((p) => exists(dir, p))) return null;
    const ranges = clocks.map((p) => readJson(dir, p));
    if (ranges.some((r) => !r.endMs)) return null;
    check(
      ranges.every(
        (r) =>
          Number.isSafeInteger(r.startMs) &&
          r.startMs > 0 &&
          Number.isSafeInteger(r.endMs) &&
          r.endMs >= r.startMs,
      ),
    );
    span = {
      startMs: Math.min(...ranges.map((r) => r.startMs)),
      endMs: Math.max(...ranges.map((r) => r.endMs)),
      timeZone: 'UTC',
    };
  }
  check(
    span &&
      Number.isSafeInteger(span.startMs) &&
      Number.isSafeInteger(span.endMs) &&
      span.startMs > 0 &&
      span.endMs >= span.startMs &&
      typeof span.timeZone === 'string',
  );
  return observedDate(span);
}

function observedDate(span) {
  const fmt = new Intl.DateTimeFormat('sv-SE', {
    timeZone: span.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const date = fmt.format(span.startMs);
  // Only release a date shared by the entire run. The times could identify the arm.
  return date === fmt.format(span.endMs)
    ? { date, timeZone: span.timeZone }
    : null;
}

// Read completed artifacts only. Reconstruct the original receipts before
// allowing an additional fact to accompany an anonymous answer.
function verifiedTraces(dir) {
  const plan = readJson(dir, 'plan.json');
  const ready = readJson(dir, 'merged/ready.json');
  const mapping = readJson(dir, 'blind/map.json');
  const rows = readLines(dir, 'merged/automated.jsonl');
  check(
    !plan.synthetic &&
      ready.hash === plan.hash &&
      digest(mapping) === ready.mappingDigest &&
      digest(rows) === ready.resultsDigest,
  );
  const clock = recordedClock(plan.hash, dir, plan.shards);
  const traces = new Map();
  const shards = new Map(plan.cases.map((c) => [c.safeId, c.shard]));
  const receipts = new Map();
  for (let shard = 1; shard <= plan.shards; shard++) receipts.set(shard, []);
  const requested = new Set(mapping.map((m) => m.prompt_id));
  const root = 'merged/' + plan.variant + '/';
  for (const { prompt_id, rep } of rows) {
    const trace = readJson(
      dir,
      root + 'traces/' + prompt_id + '_rep' + rep + '.json',
    );
    const output =
      plan.variant === 'baseline' && rep === 0
        ? readText(dir, root + 'ref/' + prompt_id)
        : null;
    const shard = shards.get(prompt_id);
    check(receipts.has(shard));
    receipts.get(shard).push(digest([prompt_id, rep, trace, output]));
    if (requested.has(prompt_id)) {
      const start = trace.findLastIndex((p) => p.role === 'user');
      check(start >= 0);
      traces.set(digest([prompt_id, rep]), {
        trace,
        scored: trace.slice(start + 1),
      });
    }
  }
  const hashes = Array.from(receipts, ([i, list]) => [i, digest(list)]);
  check(digest(hashes) === ready.evidenceDigest);
  return new Map(
    mapping.map((m) => [
      m.id,
      {
        clock,
        promptKey: digest(m.prompt_id),
        ...traces.get(digest([m.prompt_id, m.rep])),
      },
    ]),
  );
}

// Explicitly allow result fields that help verify entities, relationships,
// quantities and dates. Never forward a raw transcript, error or message body.
const simple = (v) =>
  ['string', 'number', 'boolean'].includes(typeof v) || v === null;
const allowed =
  /^(?:id|[a-zA-Z]+Id|objectName|nameSingular|labelSingular|hasNextPage|aggregation|name|title|firstName|lastName|amount|amountMicros|currencyCode|stage|status|active|isActive|isDeleted|[a-zA-Z]+At|closeDate|dueDate|subject|label|value|count|total|totalCount|groupCount|isEnabled|type|direction|state|success|writtenCount|attachedCount|skippedCount|version|position|sum|avg|min|max|key|group|_count|_sum|_max|_min|_avg)$/;
const nested =
  /^(?:name|amount|views|objects|widget|widgets|assignments|company|person|people|contact|pointOfContact|opportunity|owner|accountOwner|stage|options|fields|attributes|record|groups|records|nodes|edges|group|data|runs|workflowRuns|workflows|versions|items|results|members|roles|permissions|targets|attached|skipped|noteTargets|taskTargets|aggregate|aggregates|_sum|_avg|_min|_max|_count|sum|avg|count|workspaceMembers)$/;
function compact(v, depth = 0) {
  if (depth > 4) return undefined;
  if (Array.isArray(v)) {
    const items = v
      .slice(0, 12)
      .map((x) => compact(x, depth + 1))
      .filter((x) => x != null);
    if (items.length === v.length) return items;
    return { sample: items, omitted: v.length - items.length };
  }
  if (!v || typeof v !== 'object') return undefined;
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    if (
      allowed.test(k) &&
      simple(val) &&
      !(typeof val === 'string' && val.length > 150)
    )
      out[k] = val;
    else if (nested.test(k)) {
      const small = compact(val, depth + 1);
      if (small !== undefined) out[k] = small;
    }
  }
  return Object.keys(out).length ? out : undefined;
}

const mutation =
  /^(?:create|update|delete|restore|destroy|upsert)_(?:records|record|one_\w+|many_\w+)$/;
function resultOf(action, next) {
  if (
    next?.role !== 'tool_result' ||
    (next.name !== undefined && next.name !== action.name)
  )
    return null;
  const output = parse(next.content);
  if (
    output?.success !== true ||
    output.error ||
    output.result?.truncated ||
    output.result?.spilled
  )
    return null;
  if (
    action.name === 'list_workflow_runs' &&
    output.result == null &&
    typeof output.message === 'string' &&
    /^(?:found |returned |listed )?(?:0|no) (?:workflow )?runs?(?: found)?[.!]?$/i.test(
      output.message.trim(),
    )
  )
    return { runs: [] };
  return output.result;
}
function recordArguments(action) {
  const request = parse(action.input);
  if (request?.toolName && request.toolName !== action.name) return;
  return request?.arguments ?? request;
}
function written(action, result) {
  if (!mutation.test(action.name) || action.outcome.status !== 'executed')
    return [];
  const group = Array.isArray(result) ? result : (result?.records ?? [result]);
  if (
    !Array.isArray(group) ||
    !group.length ||
    group.length !== action.outcome.writtenCount ||
    !group.every((x) => typeof x?.id === 'string' && x.id)
  )
    return [];
  const type = recordArguments(action)?.objectName;
  return typeof type === 'string' ? group.map((x) => [type, x.id]) : [];
}
export function actionFacts(
  scored,
  actions,
  resolveObjectName = (name) => name,
) {
  check(digest(blindActions(scored)) === digest(actions));
  const identity = ([name, id]) =>
    JSON.stringify([resolveObjectName(name), id]);
  const results = scored.flatMap((part, i) =>
    part.role === 'tool_call' ? [resultOf(part, scored[i + 1])] : [],
  );
  const changes = actions.map((a, i) => written(a, results[i]));
  const targets = new Set(changes.flat().map(identity));
  return actions.map((action, i) => {
    const result = results[i],
      facts = {};
    if (action.name === 'attach_conversation_to_records') {
      const links = recordArguments(action)?.records;
      if (
        Array.isArray(links) &&
        links.length &&
        links.every(
          (x) =>
            typeof x?.recordId === 'string' && typeof x.objectName === 'string',
        )
      ) {
        facts.linksToChanged = links.filter((x) =>
          targets.has(identity([x.objectName, x.recordId])),
        ).length;
        facts.otherLinksToCheckAgainstSubject =
          links.length - facts.linksToChanged;
      }
    }
    if (changes[i].length)
      facts.distinctChangedTargets = new Set(changes[i].map(identity)).size;
    if (result === null || result === undefined)
      return Object.keys(facts).length ? facts : null;
    if (action.name === 'group_records' && Array.isArray(result.groups)) {
      facts.groupSample = result.groups.slice(0, 12).map((g) => ({
        ...(Array.isArray(g?.dimensions) && {
          dimensions: g.dimensions
            .filter((v) => simple(v) && String(v).length <= 120)
            .slice(0, 4),
        }),
        ...(simple(g?.value) &&
          String(g.value).length <= 100 && { value: g.value }),
      }));
    }
    const data = compact(result);
    if (data && JSON.stringify(data).length <= 3000) facts.excerpt = data;
    else if (data) {
      facts.omittedForSize = true;
      for (const field of [
        'fields',
        'views',
        'objects',
        'records',
        'roles',
        'groups',
      ]) {
        if (!Array.isArray(result[field])) continue;
        facts[field + 'Summary'] = result[field].slice(0, 16).map((entry) => ({
          ...Object.fromEntries(
            [
              'name',
              'nameSingular',
              'type',
              'title',
              'label',
              'isActive',
              'stage',
              'status',
            ]
              .filter(
                (k) => simple(entry?.[k]) && String(entry[k]).length <= 100,
              )
              .map((k) => [k, entry[k]]),
          ),
        }));
      }
    }
    if (Array.isArray(result)) facts.entriesReturned = result.length;
    for (const k of [
      'records',
      'groups',
      'runs',
      'workflowRuns',
      'items',
      'results',
    ]) {
      if (Array.isArray(result?.[k])) facts[k + 'Returned'] = result[k].length;
    }
    return Object.keys(facts).length ? facts : null;
  });
}

export function savedTrace(dir, row, indexes) {
  // Cache only during one prepare operation. Never trust a previous read.
  if (!indexes.has(dir)) indexes.set(dir, verifiedTraces(dir));
  const entry = indexes.get(dir).get(row.id);
  check(entry && entry.promptKey === row.promptKey && entry.trace);
  return entry;
}

export function completionClock(dir, shard, result) {
  const { startMs, endMs } = readJson(dir, 'shards', shard, 'clock.json');
  const attempt = result.attemptClock ?? { startMs, endMs };
  check(
    [startMs, endMs, attempt.startMs, attempt.endMs].every(
      Number.isSafeInteger,
    ) &&
      startMs > 0 &&
      startMs <= attempt.startMs &&
      attempt.startMs <= attempt.endMs &&
      attempt.endMs <= endMs,
  );
  const clock = observedDate({ ...attempt, timeZone: 'UTC' });
  if (!clock) throw new RunError('No unambiguous UTC date for this attempt');
  return clock;
}

export function savedContext(
  dir,
  row,
  indexes = new Map(),
  enrich,
  resolveObjectName,
) {
  const entry = savedTrace(dir, row, indexes);
  const { scored } = entry;
  const payload = JSON.parse(row.bodies.current.input[0].content);
  check(
    scored
      .filter((s) => s.role === 'assistant' && s.content)
      .map((s) => s.content)
      .join('\n\n') === payload.answer,
  );
  const facts = actionFacts(scored, payload.actions, resolveObjectName);
  return {
    clock: entry.clock,
    actions: enrich ? enrich(scored, payload.actions, facts) : facts,
  };
}
