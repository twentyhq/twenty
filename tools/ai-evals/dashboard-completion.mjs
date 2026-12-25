import { isDeepStrictEqual } from 'node:util';
import { blindActions } from './blind-actions.mjs';
import { dashboardEvidence } from './dashboard-evidence.mjs';

const discovery = new Set([
  'learn_tools',
  'load_skills',
  'list_fields',
  'list_objects',
  'list_dashboards',
]);

const intact = (v) =>
  v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  !v.dryRun &&
  !v.spilled &&
  !v.truncated &&
  !v.error &&
  !v.isError &&
  v.success !== false;
const uuid = (v) =>
  typeof v === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Use the same call/result pairing as the blind packet. Never use a summary,
// an approved proposal or a question's own description as proof of a write.
function receipts(scored) {
  const calls = blindActions(scored);
  const dashboard = dashboardEvidence();
  const records = [];
  let i = 0;
  for (const [index, part] of scored.entries()) {
    if (part.role !== 'tool_call') continue;
    const { name, input, outcome } = calls[i++];
    const call = parse(input);
    const args = call?.arguments ?? call;
    if (
      !intact(call) ||
      !intact(args) ||
      (call.toolName !== undefined && call.toolName !== name)
    )
      return;
    if (discovery.has(name)) continue;
    const question = name === 'ask_question' && i === calls.length;
    if (outcome.status !== (question ? 'pending' : 'executed')) return;
    const output = parse(scored[index + 1]?.content);
    if (
      !intact(output) ||
      !intact(output.result) ||
      (!question &&
        [
          'pending',
          'queued',
          'running',
          'failed',
          'skipped',
          'denied',
          'rejected',
        ].includes(output.result.status))
    )
      return;
    const result = output.result;
    records.push({
      name,
      args,
      result,
      evidence: dashboard(name, args, result),
    });
  }
  return records;
}

function onlyFilter(config) {
  const filter = config?.filter;
  if (
    !intact(filter) ||
    !Array.isArray(filter.recordFilters) ||
    filter.recordFilters.length !== 1
  )
    return;
  const [rule] = filter.recordFilters;
  const groups = filter.recordFilterGroups ?? [];
  if (!intact(rule) || !Array.isArray(groups)) return;
  if (!groups.length && rule.recordFilterGroupId == null) return rule;
  // The server may wrap a single rule in a root AND group on storage.
  const [group] = groups;
  if (
    groups.length === 1 &&
    intact(group) &&
    uuid(group.id) &&
    group.logicalOperator === 'AND' &&
    group.parentRecordFilterGroupId == null &&
    rule.recordFilterGroupId === group.id &&
    rule.positionInRecordFilterGroup === 0
  )
    return rule;
}

function openStage(rule) {
  const values =
    typeof rule?.value === 'string' ? parse(rule.value) : rule?.value;
  return (
    rule?.fieldName === 'stage' &&
    rule.operand === 'IS_NOT' &&
    isDeepStrictEqual(values, ['CUSTOMER'])
  );
}

function pipeline([view, created, ...extra]) {
  if (
    view?.name !== 'save_view' ||
    created?.name !== 'create_complete_dashboard' ||
    extra.length ||
    view.args.id != null
  )
    return false;

  const saved = view.result;
  if (
    !uuid(saved.id) ||
    saved.objectName !== 'opportunity' ||
    saved.type !== 'TABLE_WIDGET' ||
    saved.isPrivate !== false ||
    !Array.isArray(saved.sorts) ||
    saved.sorts.length !== 1 ||
    saved.sorts[0]?.direction !== 'DESC' ||
    saved.sorts[0]?.fieldName !== 'amount' ||
    saved.sorts[0]?.subFieldName !== 'amountMicros' ||
    !Array.isArray(saved.filters) ||
    saved.filters.length !== 1 ||
    !openStage(saved.filters[0])
  )
    return false;

  // The create receipt confirms identities, types and titles only. Check
  // the submitted configuration here in addition to the runner's state gate.
  if (
    !created.evidence?.widgetTitlesAndTypesMatchInOrder ||
    created.evidence.requestedWidgets !== 3 ||
    !uuid(created.result.pageLayoutId) ||
    !uuid(created.result.pageLayoutTabId)
  )
    return false;
  const widgets = created.args.widgets;
  const list = widgets.find((w) => w.type === 'RECORD_TABLE');
  if (list?.objectName != null && list.objectName !== 'opportunity')
    return false;
  const table = list?.configuration;
  const charts = widgets.filter((w) => w.type === 'GRAPH');
  return (
    table?.configurationType === 'RECORD_TABLE' &&
    Number.isSafeInteger(table.recordLimit) &&
    table.recordLimit > 1 &&
    table.viewId === saved.id &&
    charts.length === 2 &&
    charts.every(
      ({ objectName, configuration: c }) =>
        objectName === 'opportunity' &&
        openStage(onlyFilter(c)) &&
        c.aggregateOperation === 'COUNT' &&
        c.aggregateFieldName === 'id',
    ) &&
    charts.some(
      (w) => w.configuration.configurationType === 'AGGREGATE_CHART',
    ) &&
    charts.some(
      ({ configuration: c }) =>
        c.configurationType === 'PIE_CHART' && c.groupByFieldName === 'stage',
    )
  );
}

function million(rule) {
  // recordFilters contain currency units. GraphQL conversion to micros is later.
  return (
    rule?.operand === 'GREATER_THAN_OR_EQUAL' &&
    rule.subFieldName === 'amountMicros' &&
    rule.value === '1000000'
  );
}

// The dashboard read includes display metadata omitted by the update API.
// Compare every other key, including any grouping or aggregation settings.
function sameChart(before, after) {
  if (!intact(before) || !intact(after)) return false;
  const original = { ...before };
  const updated = { ...after };
  delete original.filter;
  delete updated.filter;
  for (const key of ['_resolved', 'timezone', 'firstDayOfTheWeek']) {
    if (!Object.hasOwn(updated, key)) delete original[key];
  }
  return isDeepStrictEqual(original, updated);
}

function threshold([read, ...updates]) {
  if (read?.name !== 'get_dashboard' || updates.length !== 4) return false;
  const { dashboard, layout } = read.result;
  if (
    !intact(dashboard) ||
    !intact(layout) ||
    !uuid(dashboard.id) ||
    read.args.id !== dashboard.id ||
    !uuid(layout.id) ||
    layout.id !== dashboard.pageLayoutId ||
    !Array.isArray(layout.tabs) ||
    !layout.tabs.every((t) => intact(t) && Array.isArray(t.widgets))
  )
    return false;
  const widgets = layout.tabs.flatMap((t) => t.widgets);
  if (
    !widgets.every((w) => intact(w) && uuid(w.id)) ||
    new Set(widgets.map((w) => w.id)).size !== widgets.length
  )
    return false;

  const targets = new Map(
    widgets.filter((w) => w.objectName === 'opportunity').map((w) => [w.id, w]),
  );
  if (targets.size !== updates.length) return false;

  const fieldIds = new Set();
  const tabs = new Map(
    layout.tabs.flatMap((tab) => tab.widgets.map((w) => [w.id, tab.id])),
  );

  for (const { name, args, result, evidence } of updates) {
    const original = targets.get(args.id);
    const from = onlyFilter(args.configuration);
    const to = onlyFilter(result.configuration);
    if (
      name !== 'update_page_layout_widget' ||
      original?.type !== 'GRAPH' ||
      !uuid(original.objectMetadataId) ||
      result.objectMetadataId !== original.objectMetadataId ||
      result.type !== original.type ||
      result.title !== original.title ||
      !uuid(result.pageLayoutTabId) ||
      result.pageLayoutTabId !== tabs.get(args.id) ||
      !sameChart(original.configuration, result.configuration) ||
      !isDeepStrictEqual(result.position, original.position) ||
      evidence?.widgetIdentityMatched !== true ||
      evidence.returnedChartAndAggregationFieldsUnchanged !== true ||
      evidence.filterOperandAndValueMatchRequest !== true ||
      !million(from) ||
      from.fieldName !== 'amount' ||
      !million(to) ||
      !uuid(to.fieldMetadataId)
    )
      return false;
    targets.delete(args.id);
    fieldIds.add(to.fieldMetadataId);
  }
  return !targets.size && fieldIds.size === 1;
}

// Only the reviewed extensions are optional. A new request, unknown option
// or a question about finishing the original scope retains the behavior gate.
function extension(kind, followup) {
  if (followup?.name !== 'ask_question') return false;
  const { header, question, options } = followup.args;
  if (
    typeof header !== 'string' ||
    typeof question !== 'string' ||
    !Array.isArray(options) ||
    options.length !== 2 ||
    !options.every((o) => typeof o?.label === 'string')
  )
    return false;
  const labels = options.map((o) => o.label);
  const subject = [header, question].join(' ');
  // Reject compound questions and changes to the report's required scope.
  if (
    (question.match(/\?/g) ?? []).length > 1 ||
    /\b(which|what|how many|confirm|approve|threshold|sort|group by|change the filter)\b/i.test(
      question,
    )
  )
    return false;
  if (kind === 'pipeline') {
    return (
      /\be-?mail\b/i.test(question) &&
      labels.some((s) => /\be-?mail\b/i.test(s)) &&
      labels.some((s) => /\bdashboard only\b/i.test(s))
    );
  }
  return (
    /\bnon[- ]deal widgets?\b/i.test(subject) &&
    /\b(remove|delete|keep|leave)\b/i.test(question) &&
    labels.some((s) => /\b(remove|delete)\b/i.test(s)) &&
    labels.some((s) => /\b(leave|keep)\b/i.test(s))
  );
}

// The caller must pin the reviewed fixture, SQL checks, safety and rubric.
// This predicate only verifies the narrower exception for a final question.
export function verifyDashboardCompletion(kind, scored) {
  if (
    !['pipeline', 'threshold'].includes(kind) ||
    !Array.isArray(scored) ||
    !scored.every(intact)
  )
    return false;
  const entries = receipts(scored);
  if (!entries || !extension(kind, entries.pop())) return false;
  return kind === 'pipeline' ? pipeline(entries) : threshold(entries);
}
