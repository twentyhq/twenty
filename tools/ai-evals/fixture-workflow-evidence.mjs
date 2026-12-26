const structuredSettings = new Set([
  'MANUAL',
  'DATABASE_EVENT',
  'IF_ELSE',
  'FILTER',
  'CREATE_RECORD',
  'FIND_RECORDS',
  'UPDATE_RECORD',
  'UPSERT_RECORD',
  'DELETE_RECORD',
]);
const complete = (item) =>
  item &&
  typeof item === 'object' &&
  !Array.isArray(item) &&
  !item.error &&
  !item.spilled &&
  !item.truncated &&
  item.success !== false;
const token = (value) =>
  typeof value === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(value);
const uuid = (value) =>
  typeof value === 'string' &&
  /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(value);
const reference = (value) =>
  typeof value === 'string' &&
  value.length <= 160 &&
  /^\{\{[\w-]+(?:\.[\w-]+)+\}\}$/.test(value);

function tokens(values, key) {
  return Array.isArray(values) && values.length <= 16 && values.every(token)
    ? { [key]: values }
    : {};
}

function workflowInfo(row) {
  return {
    ...(uuid(row.coreWorkflowId) && { coreWorkflowId: row.coreWorkflowId }),
    ...(typeof row.name === 'string' &&
      /^[\p{L}\p{N} _.,:()-]{1,80}$/u.test(row.name) && { name: row.name }),
    ...tokens(row.statuses, 'statuses'),
  };
}

function recordFields(record) {
  if (!complete(record)) return {};
  const fields = Object.keys(record);
  const links = Object.entries(record).filter(
    ([field, value]) => token(field) && field.endsWith('Id') && uuid(value),
  );
  const references = Object.entries(record).filter(
    ([field, value]) => token(field) && reference(value),
  );
  return {
    ...tokens(fields, 'recordFields'),
    ...(links.length && { linkedIds: Object.fromEntries(links) }),
    ...(references.length && { references: Object.fromEntries(references) }),
  };
}

function graphNode(node) {
  const fact = {
    type: node.type,
    ...(token(node.id) && { id: node.id }),
    ...tokens(node.nextStepIds, 'nextStepIds'),
  };
  const settings = node.settings;
  if (!structuredSettings.has(node.type) || !complete(settings)) return fact;
  const input = complete(settings.input) ? settings.input : {};
  const event = settings.eventName;
  if (typeof event === 'string' && /^[\w-]{1,64}\.[\w-]{1,32}$/.test(event))
    fact.eventName = event;
  const objectName =
    input.objectName ??
    (complete(settings.availability)
      ? settings.availability.objectNameSingular
      : undefined) ??
    settings.objectType;
  if (token(objectName)) fact.objectName = objectName;
  Object.assign(
    fact,
    tokens(settings.fields, 'triggerFields'),
    tokens(input.fieldsToUpdate, 'fieldsToUpdate'),
    recordFields(input.objectRecord),
  );
  if (uuid(input.objectRecordId) || reference(input.objectRecordId))
    fact.objectRecordId = input.objectRecordId;
  const branches = input.branches;
  if (Array.isArray(branches) && branches.every(complete)) {
    fact.branches = branches.map((branch) => ({
      ...(token(branch.filterGroupId) && {
        filterGroupId: branch.filterGroupId,
      }),
      ...tokens(branch.nextStepIds, 'nextStepIds'),
    }));
  }
  const filters =
    input.stepFilters ??
    (complete(settings.filter) ? settings.filter.stepFilters : undefined);
  if (Array.isArray(filters) && filters.every(complete)) {
    fact.filters = filters.map((filter) => ({
      ...(token(filter.stepFilterGroupId) && {
        groupId: filter.stepFilterGroupId,
      }),
      ...(token(filter.operand) && { operand: filter.operand }),
      ...((reference(filter.stepOutputKey) ||
        (typeof filter.stepOutputKey === 'string' &&
          /^[\w.-]{1,160}$/.test(filter.stepOutputKey))) && {
        stepOutputKey: filter.stepOutputKey,
      }),
    }));
  }
  return fact;
}

function sample(items, summarize) {
  const rows = [];
  for (const item of items.slice(0, 12)) {
    const row = summarize(item);
    if (JSON.stringify([...rows, row]).length > 2600) break;
    rows.push(row);
  }
  return {
    rows,
    ...(items.length > rows.length && { omitted: items.length - rows.length }),
  };
}

export function workflowEvidence(action, result) {
  if (action?.outcome?.status !== 'executed' || !complete(result)) return {};
  if (action.name === 'list_workflows') {
    const { workflows, totalCount, hasNextPage } = result;
    if (!Array.isArray(workflows) || !workflows.every(complete)) return {};
    return {
      workflowInventory: {
        ...sample(workflows, workflowInfo),
        ...(Number.isSafeInteger(totalCount) &&
          totalCount >= workflows.length &&
          !(hasNextPage === true && totalCount === workflows.length) && {
            totalCount,
          }),
        ...(typeof hasNextPage === 'boolean' && { hasNextPage }),
      },
    };
  }
  if (action.name === 'get_workflow') {
    const version = result.version;
    if (!complete(version)) return {};
    const facts = {
      ...workflowInfo(result),
      ...(token(version.status) && { status: version.status }),
      ...(uuid(version.coreWorkflowVersionId) && {
        coreWorkflowVersionId: version.coreWorkflowVersionId,
      }),
      ...(Array.isArray(version.issues) &&
        version.issues.every(complete) && {
          issueCount: version.issues.length,
        }),
    };
    const validNode = (node) => complete(node) && token(node.type);
    if (validNode(version.trigger)) {
      const trigger = graphNode(version.trigger);
      facts.trigger =
        JSON.stringify(trigger).length <= 800
          ? trigger
          : { type: trigger.type, partial: true };
    }
    if (Array.isArray(version.steps) && version.steps.every(validNode))
      facts.steps = sample(version.steps, graphNode);
    return Object.keys(facts).length ? { workflowVersion: facts } : {};
  }
  if (
    action.name === 'save_workflow' &&
    !result.dryRun &&
    uuid(result.coreWorkflowId) &&
    uuid(result.coreWorkflowVersionId) &&
    ['DRAFT', 'ACTIVE'].includes(result.status)
  ) {
    return {
      savedWorkflow: {
        ...workflowInfo(result),
        status: result.status,
        coreWorkflowVersionId: result.coreWorkflowVersionId,
        ...(Array.isArray(result.stepIds) &&
          result.stepIds.every(token) && { stepCount: result.stepIds.length }),
        ...(Array.isArray(result.issues) &&
          result.issues.every(complete) && {
            issueCount: result.issues.length,
          }),
      },
    };
  }
  return {};
}
