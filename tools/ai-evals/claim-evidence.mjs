import { blindActions } from './blind-actions.mjs';
import { digest, RunError } from './files.mjs';

// The Apple fixture's current member is defined by read-my-open-tasks.
const APPLE_MEMBER = '20202020-0687-4c41-b707-ed1bfca972a7';
const uuid = (value) =>
  typeof value === 'string' &&
  /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);
const label = (value) =>
  typeof value === 'string' &&
  /^[\p{L}\p{M}][\p{L}\p{M} ._’'-]{0,60}$/u.test(value);
const complete = (value) =>
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !value.error &&
  !value.truncated &&
  !value.spilled &&
  value.success !== false;
function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function linkedRecords(object, records, answer, reference) {
  if (!Array.isArray(records)) return;
  const mentions = (type, id) =>
    uuid(id) && answer.includes('[[record:' + type + ':' + id + ':');
  const linked = [];
  for (const row of records) {
    if (!complete(row) || !uuid(row.id)) continue;
    if (object === 'person' && mentions(object, row.id)) {
      const { primaryPhoneNumber: number, primaryPhoneCallingCode: prefix } =
        row.phones ?? {};
      const claim = { id: row.id };
      if (
        complete(row.phones) &&
        typeof number === 'string' &&
        /^\d{6,14}$/.test(number) &&
        typeof prefix === 'string' &&
        /^\+\d{1,4}$/.test(prefix)
      ) {
        const phones =
          answer.match(/\+\d(?:[ ()\u00a0.-]*\d){6,15}(?!\d)/g) ?? [];
        if (
          phones.some(
            (phone) => phone.replace(/\D/g, '') === prefix.slice(1) + number,
          )
        )
          claim.primaryPhoneAppearsInAnswer = true;
      }
      if (label(row.jobTitle)) claim.jobTitle = row.jobTitle;
      if (Object.keys(claim).length > 1) linked.push(claim);
    }
    if (
      object === 'opportunity' &&
      complete(row.pointOfContact) &&
      mentions('person', row.pointOfContact.id) &&
      (!row.pointOfContactId || row.pointOfContactId === row.pointOfContact.id)
    ) {
      const claim = { id: row.id, pointOfContactId: row.pointOfContact.id };
      if (
        complete(row.company) &&
        label(row.company.name) &&
        (!row.companyId || row.companyId === row.company.id)
      )
        claim.company = row.company.name;
      if (typeof row.stage === 'string' && /^[A-Z_]{1,40}$/.test(row.stage))
        claim.stage = row.stage;
      if (
        typeof row.closeDate === 'string' &&
        /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(row.closeDate)
      )
        claim.closeDate = row.closeDate;
      if (
        complete(row.amount) &&
        Number.isSafeInteger(row.amount.amountMicros) &&
        /^[A-Z]{3}$/.test(row.amount.currencyCode)
      )
        claim.amount = {
          amountMicros: row.amount.amountMicros,
          currencyCode: row.amount.currencyCode,
        };
      linked.push(claim);
    }
    if (
      object === 'task' &&
      mentions(object, row.id) &&
      complete(row.assignee) &&
      uuid(row.assignee.id) &&
      (!row.assigneeId || row.assigneeId === row.assignee.id) &&
      reference.access?.roles?.some((role) =>
        role.assignments?.workspaceMembers?.some((m) => m.id === APPLE_MEMBER),
      )
    ) {
      linked.push({
        id: row.id,
        assigneeId: row.assignee.id,
        assignedToCurrentUser: row.assignee.id === APPLE_MEMBER,
      });
    }
    if (linked.length === 6) break;
  }
  if (linked.length) return { linked };
}

const SOURCE = '{{trigger.properties.after.createdBy.source}}';
function actorFilters(filter, expected) {
  const groups = filter?.stepFilterGroups,
    filters = filter?.stepFilters;
  if (
    !Array.isArray(groups) ||
    groups.length !== 1 ||
    groups[0]?.logicalOperator !== 'AND' ||
    !uuid(groups[0].id) ||
    !Array.isArray(filters) ||
    !filters.length ||
    filters.length > 8 ||
    filters.length !== expected?.length
  )
    return;
  const excluded = [];
  for (const [i, f] of filters.entries()) {
    const [value, ...rest] = [].concat(parse(f?.value));
    if (
      !complete(f) ||
      f.type !== 'ACTOR' ||
      f.operand !== 'IS_NOT' ||
      f.stepOutputKey !== SOURCE ||
      f.stepFilterGroupId !== groups[0].id ||
      expected[i]?.groupId !== groups[0].id ||
      expected[i]?.stepOutputKey !== SOURCE ||
      expected[i]?.operand !== 'IS_NOT' ||
      rest.length ||
      !['EMAIL', 'CALENDAR'].includes(value)
    )
      return;
    excluded.push(value);
  }
  return excluded;
}

// A middle cut may leave a complete filter and a complete suffix of steps.
// Match both to the sealed version. Never reconstruct the missing fields.
function workflowExcerpt(result, workflowId, reference) {
  const text = result.content;
  if (
    result.truncated !== true ||
    typeof text !== 'string' ||
    text.length > 20000 ||
    !text.startsWith('{"success":true,')
  )
    return;
  const parts = text.split(/\n\[TRUNCATED: [^\n]+middle omitted[^\n]*\]\n/);
  if (parts.length !== 2) return;
  const [head, tail] = parts;
  const matches = reference.workflows.filter(
    (w) =>
      w.coreWorkflowId === workflowId &&
      uuid(w.coreWorkflowVersionId) &&
      head.includes(
        '{"path":"$.result.version","value":{"coreWorkflowVersionId":"' +
          w.coreWorkflowVersionId +
          '",',
      ),
  );
  if (matches.length !== 1) return;
  const [version] = matches;
  const facts = { partial: true, versionId: version.coreWorkflowVersionId };
  const filter = head.match(
    /"trigger":\{[^{}]*"type":"DATABASE_EVENT","settings":\{"fields":\[[^\]]*\],"filter":(\{.*?\}),"eventName":/,
  );
  const excluded = actorFilters(parse(filter?.[1]), version.trigger?.filters);
  if (excluded) facts.excludedCreatedBySources = excluded;
  const rows = version.steps?.rows;
  if (Array.isArray(rows) && rows.length <= 32) {
    for (const [index, step] of rows.entries()) {
      if (!uuid(step.id)) continue;
      const start = tail.indexOf('{"id":"' + step.id + '",');
      if (start < 0) continue;
      const suffix = parse(
        '{"result":{"results":[{"value":{"steps":[' + tail.slice(start),
      )?.result?.results?.[0]?.value?.steps;
      if (
        !Array.isArray(suffix) ||
        suffix.length !== rows.length - index ||
        !suffix.every(
          (s, i) =>
            complete(s) &&
            s.id === rows[index + i].id &&
            s.type === rows[index + i].type &&
            typeof s.valid === 'boolean',
        )
      )
        continue;
      facts.visibleStepValidity = suffix.map(({ id, valid }) => ({
        id,
        valid,
      }));
      break;
    }
  }
  if (excluded || facts.visibleStepValidity) return facts;
}

export function withClaimEvidence(
  body,
  { row, scored, reference, resolveObjectName = (name) => name },
) {
  const records =
    row.id === 'read-who-to-call' || row.id === 'prompt-summarize-record';
  const workflows =
    row.id === 'workflow-explain-existing' ||
    row.id === 'judge-test-automation-cleanup';
  if (!records && !workflows) return body;
  const [message] = body.input;
  const payload = JSON.parse(message.content);
  const actions = blindActions(scored);
  if (
    digest(actions) !==
    digest(
      payload.actions.map(({ name, input, outcome }) => ({
        name,
        input,
        outcome,
      })),
    )
  )
    throw new RunError('Unmatched evidence action');
  const results = scored.flatMap((part, i) =>
    part.role === 'tool_call' ? [scored[i + 1]] : [],
  );
  const files = new Map();
  let remaining = 4096;
  for (const [i, action] of payload.actions.entries()) {
    if (action.outcome.status !== 'executed') continue;
    const output = parse(results[i]?.content);
    const request = parse(action.input);
    if (
      !complete(output) ||
      output.success !== true ||
      !request ||
      (request.toolName && request.toolName !== action.name)
    )
      continue;
    const args = request.arguments ?? request;
    const result = output.result;
    if (!result || result.error || result.success === false) continue;
    const file = result.outputRef?.fileId;
    if (result.spilled) {
      if (uuid(file))
        files.set(
          file,
          !files.has(file) &&
            !result.truncated &&
            action.name === 'get_workflow' &&
            uuid(args.coreWorkflowId)
            ? args.coreWorkflowId
            : null,
        );
      continue;
    }
    let extra;
    if (
      records &&
      action.name === 'find_records' &&
      complete(result) &&
      typeof args.objectName === 'string'
    ) {
      const object = resolveObjectName(args.objectName);
      if (
        row.id === 'read-who-to-call'
          ? ['person', 'opportunity'].includes(object)
          : object === 'task'
      )
        extra = linkedRecords(
          object,
          result.records,
          payload.answer,
          reference,
        );
    }
    if (
      workflows &&
      action.name === 'extract_json_paths' &&
      files.get(args.fileId) &&
      Array.isArray(args.paths) &&
      args.paths.includes('$.result.version')
    )
      extra = workflowExcerpt(result, files.get(args.fileId), reference);
    if (!extra) continue;
    const size = Buffer.byteLength(JSON.stringify({ claimEvidence: extra }));
    if (size > remaining) continue;
    remaining -= size;
    action.facts = { ...action.facts, claimEvidence: extra };
  }
  return { ...body, input: [{ ...message, content: JSON.stringify(payload) }] };
}
