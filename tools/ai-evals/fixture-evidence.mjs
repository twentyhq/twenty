import { blindActions } from './blind-actions.mjs';
import { digest, RunError } from './files.mjs';

const RELATIONS = new Set([
  'attachments',
  'people',
  'opportunities',
  'pointOfContactForOpportunities',
  'taskTargets',
  'noteTargets',
  'calendarEventTargets',
  'messageThreadTargets',
  'inboxThreadTargets',
  'calendarEventParticipants',
  'messageParticipants',
  'timelineActivities',
  'listMemberships',
  'assignedTasks',
  'ownedOpportunities',
  'tasks',
  'notes',
  'messages',
  'emails',
  'calendarEvents',
  'messageThreads',
  'workspaceMembers',
  'members',
  'roles',
  'assignments',
]);
const TARGETS = {
  taskTargets: 'taskId',
  noteTargets: 'noteId',
  calendarEventTargets: 'calendarEventId',
  messageThreadTargets: 'messageThreadId',
  inboxThreadTargets: 'inboxThreadId',
};
const REFERENCES = [
  'assignee',
  'workspaceMember',
  'accountOwner',
  'owner',
  'pointOfContact',
  'company',
  'person',
  'opportunity',
  'role',
  'targetCompany',
  'targetPerson',
  'targetOpportunity',
  'task',
  'note',
  'calendarEvent',
  'messageThread',
];
const isId = (value) =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
const incomplete = (value) =>
  value?.truncated || value?.spilled || value?.error;

function parse(content) {
  try {
    return JSON.parse(content);
  } catch {
    return null;
  }
}

function count(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

const FORMATS = new Set([
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'xls',
  'xlsx',
  'csv',
  'png',
  'jpeg',
  'jpg',
  'txt',
  'zip',
]);

function formats(entries) {
  const counts = {};
  for (const entry of entries) {
    const file = Array.isArray(entry.file) ? entry.file[0] : null;
    const extension =
      file?.extension ??
      (typeof entry.name === 'string'
        ? entry.name.match(/\.(\w+)$/)?.[1]
        : undefined);
    const type =
      typeof extension === 'string'
        ? extension.replace(/^\./, '').toLowerCase()
        : undefined;
    if (FORMATS.has(type)) counts[type] = (counts[type] ?? 0) + 1;
  }
  return counts;
}

function relationships(row, index) {
  if (!row || typeof row !== 'object' || incomplete(row)) return;
  const links = {};
  const members = row.assignments?.workspaceMembers;
  const fields =
    members && !row.workspaceMembers && !incomplete(row.assignments)
      ? { ...row, workspaceMembers: members }
      : row;
  for (const [field, entries] of Object.entries(fields)) {
    if (!RELATIONS.has(field) || !Array.isArray(entries)) continue;
    if (
      !entries.every(
        (item) =>
          item &&
          typeof item === 'object' &&
          !Array.isArray(item) &&
          !incomplete(item),
      )
    )
      continue;
    const fact = { returned: entries.length };
    // A link ID identifies the association, not the underlying note or task.
    const key = TARGETS[field] ?? 'id';
    const ids = entries.map((entry) => entry[key]);
    if (ids.length && ids.every(isId)) {
      fact.distinctReturned = new Set(ids).size;
      if (TARGETS[field] && ids.length <= 4)
        fact[key + 's'] = [...new Set(ids)];
      if (field === 'workspaceMembers' && ids.length <= 8)
        fact.memberIds = [...new Set(ids)];
    }
    if (field === 'attachments') {
      const types = formats(entries);
      if (Object.keys(types).length) fact.byExtension = types;
    }
    links[field] = fact;
  }
  for (const name of REFERENCES) {
    const field = name + 'Id';
    const value = Object.hasOwn(row, field) ? row[field] : row[name]?.id;
    if (isId(value) || value === null) links[field] = value;
  }
  if (Object.keys(links).length)
    return { row: index + 1, ...(isId(row.id) && { id: row.id }), ...links };
}

function writeComparison(input, rows) {
  const filter = input?.filter?.id;
  const exact = input?.id ?? filter?.eq;
  const ids = exact ? [exact] : filter?.in;
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    !ids.every(isId) ||
    !rows.every((row) => isId(row?.id))
  )
    return {};
  const requested = new Set(ids);
  const returned = new Set(rows.map((row) => row.id));
  const matched = [...returned].filter((id) => requested.has(id)).length;
  return {
    writeIds: { requested: requested.size, returned: returned.size, matched },
  };
}

function details(action, result) {
  const { name, outcome } = action;
  if (/^(group_records|group_by_\w+)$/.test(name)) {
    const groups = result.groups;
    if (
      result.aggregation !== 'COUNT' ||
      !Array.isArray(groups) ||
      !groups.length
    )
      return {};
    const counts = groups.map((group) =>
      incomplete(group) ? undefined : count(group?.value),
    );
    if (counts.some((value) => value === undefined)) return {};
    const sum = counts.reduce((total, value) => total + value, 0);
    return Number.isSafeInteger(sum) ? { sumOfReturnedGroupCounts: sum } : {};
  }
  const read = /^(find_records|find_many_\w+)$/.test(name);
  const write = outcome.writtenCount !== undefined;
  if (
    !read &&
    !write &&
    name !== 'list_roles' &&
    !/^(search_records|find_one_\w+|find_record)$/.test(name)
  )
    return {};
  const rows =
    name === 'list_roles'
      ? result.roles
      : Array.isArray(result)
        ? result
        : (result.records ?? [result]);
  if (!Array.isArray(rows) || rows.some(incomplete)) return {};
  const extra = {};
  if (read && Array.isArray(result.records)) {
    const total = count(result.count);
    if (
      total !== undefined &&
      total >= rows.length &&
      !(result.hasNextPage === true && total === rows.length)
    )
      extra.totalMatches = total;
    if (typeof result.hasNextPage === 'boolean')
      extra.hasNextPage = result.hasNextPage;
  }
  if (write && rows.length === outcome.writtenCount)
    Object.assign(extra, writeComparison(parse(action.input), rows));
  const sample = [];
  for (const [index, row] of rows.slice(0, 8).entries()) {
    const entry = relationships(row, index);
    if (!entry) continue;
    if (JSON.stringify([...sample, entry]).length > 3000) break;
    sample.push(entry);
  }
  if (sample.length) {
    extra.relationshipSample = sample;
    if (sample.length < rows.length)
      extra.rowsWithoutSummary = rows.length - sample.length;
  }
  return extra;
}

export function enrichActionFacts(scored, actions, facts) {
  if (
    !Array.isArray(facts) ||
    digest(blindActions(scored)) !== digest(actions) ||
    facts.length !== actions.length
  )
    throw new RunError('Unverified fixture evidence');
  const results = scored.flatMap((part, index) =>
    part.role === 'tool_call' ? [scored[index + 1]] : [],
  );
  return actions.map((action, index) => {
    const base = facts[index];
    const next = results[index];
    if (action.outcome.status !== 'executed' || next?.role !== 'tool_result')
      return base;
    const output = parse(next.content);
    if (
      output?.success !== true ||
      !output.result ||
      incomplete(output) ||
      incomplete(output.result)
    )
      return base;
    const extra = details(action, output.result);
    return Object.keys(extra).length ? { ...base, ...extra } : base;
  });
}
