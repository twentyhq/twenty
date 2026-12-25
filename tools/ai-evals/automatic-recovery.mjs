import { blindActions } from './blind-actions.mjs';
import { digest, RunError } from './files.mjs';
import { workflowEvidence } from './fixture-workflow-evidence.mjs';

const MAX_ACTION_BYTES = 4096;
const MAX_PACKET_BYTES = 12288;
const ROLE_PERMISSIONS = [
  'canReadAllObjectRecords',
  'canUpdateAllObjectRecords',
  'canUpdateAllSettings',
  'canAccessAllTools',
  'canBeAssignedToUsers',
];

function parse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

const usable = (value) =>
  value &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  !value.error &&
  !value.truncated &&
  value.success !== false;
const identity = (value) =>
  typeof value === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const token = (value) =>
  typeof value === 'string' && /^[a-zA-Z][a-zA-Z0-9_]{0,79}$/.test(value);
const label = (value) =>
  typeof value === 'string' &&
  /^[\p{L}\p{M}][\p{L}\p{M} ._’'-]{0,60}$/u.test(value);

function roleSummary(roles) {
  if (!Array.isArray(roles) || !roles.length || roles.length > 32) return;
  const rows = [];
  for (const role of roles) {
    if (!usable(role) || role.spilled || !label(role.label)) return;
    const entry = { label: role.label };
    for (const field of ROLE_PERMISSIONS)
      if (typeof role[field] === 'boolean') entry[field] = role[field];
    rows.push(entry);
  }
  return { returnedRoles: rows };
}

function fieldSummary(objectName, fields) {
  if (
    !token(objectName) ||
    !Array.isArray(fields) ||
    !fields.length ||
    fields.length > 100 ||
    !fields.every((f) => usable(f) && !f.spilled && token(f.name))
  )
    return;
  return { objectName, returnedFieldNames: fields.map((f) => f.name) };
}

function activitySummary(objectName, records) {
  if (
    !Array.isArray(records) ||
    ![
      'calendarEvent',
      'calendarEventParticipant',
      'call',
      'callParticipant',
    ].includes(objectName)
  )
    return;
  const rows = [];
  for (const [index, row] of records.slice(0, 12).entries()) {
    if (!usable(row) || row.spilled) continue;
    const fields = {};
    if (objectName === 'calendarEvent' && typeof row.isCanceled === 'boolean')
      fields.isCanceled = row.isCanceled;
    if (objectName === 'call' && token(row.outcome))
      fields.outcome = row.outcome;
    if (objectName.endsWith('Participant')) {
      if (label(row.displayName)) fields.displayName = row.displayName;
      if (token(row.responseStatus)) fields.responseStatus = row.responseStatus;
      if (token(row.role)) fields.role = row.role;
      if (typeof row.isOrganizer === 'boolean')
        fields.isOrganizer = row.isOrganizer;
    }
    if (!Object.keys(fields).length) continue;
    for (const key of [
      'id',
      'callId',
      'calendarEventId',
      'personId',
      'workspaceMemberId',
    ])
      if (identity(row[key])) fields[key] = row[key];
    rows.push({ row: index + 1, ...fields });
  }
  if (rows.length) return { objectName, activitySample: rows };
}

// Wildcard lookups may skip missing properties. Do not zip parallel
// arrays of role names and permissions or infer completeness from a page.
function extracted(source, args, results) {
  if (!source || !Array.isArray(args.paths) || !Array.isArray(results)) return;
  const version = {};
  for (const item of results) {
    if (!usable(item) || item.spilled || !args.paths.includes(item.path))
      continue;
    const { path, value } = item;
    if (source === 'list_roles') {
      if (path === '$.result.roles') return roleSummary(value);
      if (
        path === '$.result.roles[*].label' &&
        Array.isArray(value) &&
        value.length &&
        value.length <= 32 &&
        value.every(label)
      )
        return { returnedRoleLabels: value };
    }
    if (source === 'get_workflow') {
      if (path === '$.result.version.trigger') version.trigger = value;
      if (
        path === '$.result.version.steps' ||
        path === '$.result.version.steps[*]'
      )
        version.steps = value;
    }
  }
  if (source === 'get_workflow') {
    const { workflowVersion } = workflowEvidence(
      { name: source, outcome: { status: 'executed' } },
      { version },
    );
    if (workflowVersion) return { extractedWorkflowParts: workflowVersion };
  }
}

function collect(name, args, result, base, spills, resolveObjectName) {
  if (name === 'extract_json_paths')
    return extracted(spills.get(args.fileId), args, result.results);
  if (name === 'list_roles') return roleSummary(result.roles);
  if (typeof args.objectName !== 'string') return;
  const objectName = resolveObjectName(args.objectName);
  if (name === 'find_records')
    return activitySummary(objectName, result.records);
  if (
    name === 'list_fields' &&
    (base?.omittedForSize || base?.excerpt?.fields?.omitted)
  )
    return fieldSummary(objectName, result.fields);
  if (
    name === 'list_objects' &&
    args.includeFields === true &&
    Array.isArray(result.objects)
  ) {
    const matches = result.objects.filter(
      (row) => row?.nameSingular === objectName,
    );
    const [match] = matches;
    if (matches.length === 1 && usable(match) && !match.spilled)
      return fieldSummary(match.nameSingular, match.fields);
  }
}

export function recoverEvidence(
  scored,
  actions,
  facts,
  resolveObjectName = (name) => name,
) {
  if (
    !Array.isArray(facts) ||
    digest(blindActions(scored)) !== digest(actions) ||
    facts.length !== actions.length
  )
    throw new RunError('Unverified recovery evidence');
  const results = scored.flatMap((part, i) =>
    part.role === 'tool_call' ? [scored[i + 1]] : [],
  );
  const spills = new Map();
  let remaining = MAX_PACKET_BYTES;
  return actions.map((action, i) => {
    const base = facts[i],
      next = results[i];
    if (
      action.outcome.status !== 'executed' ||
      next?.role !== 'tool_result' ||
      base?.recoveredEvidence
    )
      return base;
    const output = parse(next.content);
    const request = parse(action.input);
    if (
      output?.success !== true ||
      !usable(output) ||
      output.spilled ||
      !usable(output.result) ||
      !request
    )
      return base;
    const name =
      action.name === 'execute_tool' ? request.toolName : action.name;
    if (request.toolName && request.toolName !== name) return base;
    const result = output.result;
    if (result.spilled) {
      // A file can be trusted only through its successful originating receipt.
      // Never use the spill preview or free-text search snippets as field values.
      const id = result.outputRef?.fileId;
      if (identity(id)) spills.set(id, spills.has(id) ? null : name);
      return base;
    }
    const extra = collect(
      name,
      request.arguments ?? request,
      result,
      base,
      spills,
      resolveObjectName,
    );
    if (!extra) return base;
    const size = Buffer.byteLength(
      JSON.stringify({ recoveredEvidence: extra }),
      'utf8',
    );
    if (size > Math.min(remaining, MAX_ACTION_BYTES)) return base;
    remaining -= size;
    return { ...base, recoveredEvidence: extra };
  });
}
