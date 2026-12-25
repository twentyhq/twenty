const uuid = (value) =>
  typeof value === 'string' &&
  /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);
const failed = (item) =>
  item?.error ||
  item?.isError ||
  item?.spilled ||
  item?.truncated ||
  item?.success === false;
const complete = (item) =>
  item && typeof item === 'object' && !Array.isArray(item) && !failed(item);
const permissions = ['canRead', 'canUpdate', 'canSoftDelete', 'canDelete'];

// Custom role names can contain personal details or instructions. Omit the
// entire list if any label is unknown, to avoid implying a partial list is full.
const genericRoles = new Set([
  'Admin',
  'Administrator',
  'Member',
  'Guest',
  'Manager',
  'Viewer',
  'Editor',
  'Read Only',
  'Read-only',
  'Owner',
]);

const individualPrefix = 'Individual role of ';
function roleFacts(roles) {
  if (!Array.isArray(roles)) return;
  const ids = new Set();
  const roleLabels = [];
  let individualRolesReturned = 0;
  for (const role of roles) {
    if (!uuid(role?.id) || ids.has(role.id.toLowerCase())) return;
    ids.add(role.id.toLowerCase());
    const { label } = role;
    if (genericRoles.has(label)) roleLabels.push(label);
    else if (
      typeof label === 'string' &&
      label.startsWith(individualPrefix) &&
      uuid(label.slice(individualPrefix.length))
    )
      individualRolesReturned++;
    else return;
  }
  return {
    roleLabels: roleLabels.sort(),
    ...(individualRolesReturned && { individualRolesReturned }),
  };
}

export function accessEvidence(
  action,
  result,
  resolveObjectName = (name) => name,
) {
  if (
    action?.name !== 'check_record_access' ||
    action.outcome?.status !== 'executed' ||
    failed(action.outcome) ||
    typeof action.input !== 'string' ||
    !complete(result)
  )
    return;

  let call;
  try {
    call = JSON.parse(action.input);
  } catch {
    return;
  }
  if (!complete(call) || call.dryRun || result.dryRun) return;
  if (
    call.toolName !== action.name ||
    !complete(call.arguments) ||
    call.arguments.dryRun
  )
    return;
  const { workspaceMemberId, objectName, recordIds } = call.arguments;
  const { workspaceMember, accessGroupPropagation, records, roles } = result;

  if (
    (Array.isArray(roles) && roles.some(failed)) ||
    !uuid(workspaceMemberId) ||
    !complete(workspaceMember) ||
    workspaceMember.id !== workspaceMemberId ||
    typeof objectName !== 'string' ||
    !objectName.trim() ||
    typeof result.objectName !== 'string' ||
    !result.objectName.trim() ||
    resolveObjectName(result.objectName) !== resolveObjectName(objectName) ||
    !complete(accessGroupPropagation) ||
    accessGroupPropagation.isInProgress !== false ||
    accessGroupPropagation.remainingRecordCount !== 0 ||
    !Number.isSafeInteger(accessGroupPropagation.totalRecordCount) ||
    accessGroupPropagation.totalRecordCount < 0 ||
    !Array.isArray(recordIds) ||
    !recordIds.length ||
    !recordIds.every(uuid) ||
    !Array.isArray(records) ||
    records.length !== recordIds.length
  )
    return;

  // Deleting each ID once permits reordered results, never a repeated row
  // standing in for another record. An absent permission is not a denial.
  const remaining = new Map(recordIds.map((id) => [id.toLowerCase(), id]));
  if (remaining.size !== recordIds.length) return;
  const facts = { scope: 'requestedRecordsOnly', checkedCount: records.length };
  for (const key of permissions) facts[key + 'Count'] = 0;
  for (const row of records) {
    if (!complete(row) || !uuid(row.recordId)) return;
    const id = row.recordId.toLowerCase();
    if (remaining.get(id) !== row.recordId) return;
    remaining.delete(id);
    for (const key of permissions) {
      if (typeof row[key] !== 'boolean') return;
      if (row[key]) facts[key + 'Count']++;
    }
  }

  return { ...facts, ...roleFacts(roles) };
}
