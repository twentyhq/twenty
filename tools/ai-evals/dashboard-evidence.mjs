import { isDeepStrictEqual } from 'node:util';

const id = (value) =>
  typeof value === 'string' &&
  /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);
const plain = (v) =>
  v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  !v.spilled &&
  !v.truncated &&
  !v.error &&
  !v.isError &&
  v.success !== false;
const token = (v) =>
  typeof v === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,80}$/.test(v);

function filters(configuration) {
  if (!plain(configuration)) return;
  if (!Object.hasOwn(configuration, 'filter') || configuration.filter === null)
    return [];
  const filter = configuration.filter;
  if (
    !plain(filter) ||
    !Array.isArray(filter.recordFilters) ||
    !filter.recordFilters.every(plain)
  )
    return;
  return filter.recordFilters;
}

function aggregate(config) {
  if (!plain(config)) return {};
  const rules = filters(config);
  const fields = [
    'configurationType',
    'aggregateOperation',
    'aggregateFieldName',
    'primaryAxisGroupByFieldName',
    'groupByFieldName',
  ];
  return {
    ...Object.fromEntries(
      fields.filter((k) => token(config[k])).map((k) => [k, config[k]]),
    ),
    ...(rules && { configuredFilterCount: rules.length }),
  };
}

function creation(input, result) {
  if (
    !plain(result) ||
    !id(result.dashboardId) ||
    ![input.widgets, result.widgets].every(
      (w) => Array.isArray(w) && w.length && w.every(plain),
    ) ||
    !result.widgets.every((w) => id(w.id)) ||
    new Set(result.widgets.map((w) => w.id)).size !== result.widgets.length
  )
    return;
  const requested = input.widgets;
  const returned = result.widgets;
  const matching =
    requested.length === returned.length &&
    requested.every(
      (w, i) =>
        typeof w.title === 'string' &&
        w.title === returned[i].title &&
        w.type === returned[i].type,
    );
  return {
    dashboardCreated: true,
    requestedWidgets: requested.length,
    returnedWidgets: returned.length,
    widgetTitlesAndTypesMatchInOrder: matching,
    // Creation returns identifiers, not a readback of the stored chart queries.
    ...(matching &&
      requested.length <= 8 && {
        submittedConfiguration: requested.map((w) =>
          aggregate(w.configuration),
        ),
      }),
  };
}

function comparison(input, result, old) {
  const submitted = filters(input.configuration);
  const stored = filters(result.configuration);
  const prior = filters(old);
  const facts = { widgetIdentityMatched: true };
  if (prior) facts.filtersInPreviousRead = prior.length;
  if (stored) facts.filtersInUpdateResult = stored.length;
  if (old && plain(result.configuration)) {
    const fields = [
      'aggregateOperation',
      'aggregateFieldMetadataId',
      'primaryAxisGroupByFieldMetadataId',
      'secondaryAxisGroupByFieldMetadataId',
      'configurationType',
    ];
    const known = fields.filter((k) => Object.hasOwn(old, k));
    if (
      known.length &&
      known.every((k) => Object.hasOwn(result.configuration, k))
    )
      facts.returnedChartAndAggregationFieldsUnchanged = known.every(
        (k) => old[k] === result.configuration[k],
      );
    if (prior?.length && stored?.length)
      facts.identicalFilterDefinition = isDeepStrictEqual(
        old.filter,
        result.configuration.filter,
      );
  }
  if (submitted?.length !== 1 || stored?.length !== 1) return facts;
  const from = submitted[0],
    to = stored[0];
  const fieldMatched =
    id(from.fieldMetadataId) && from.fieldMetadataId === to.fieldMetadataId;
  if (
    token(from.operand) &&
    from.operand === to.operand &&
    ['string', 'number'].includes(typeof from.value) &&
    ['string', 'number'].includes(typeof to.value) &&
    String(from.value) === String(to.value) &&
    from.subFieldName === to.subFieldName
  ) {
    facts.filterOperandAndValueMatchRequest = true;
    facts.returnedOperand = from.operand;
    if (token(to.subFieldName)) facts.returnedSubfield = to.subFieldName;
    if (fieldMatched) facts.filterFieldIdMatched = true;
    if (token(from.fieldName)) facts.submittedFilterField = from.fieldName;
  }
  return facts;
}

export function dashboardEvidence() {
  const initial = new Map();
  function remember(widget) {
    if (plain(widget) && id(widget.id) && plain(widget.configuration))
      initial.set(widget.id.toLowerCase(), widget.configuration);
  }
  return (name, input, result) => {
    if (!plain(input) || input.dryRun || result?.dryRun) return;
    if (name === 'create_complete_dashboard') return creation(input, result);
    if (name === 'get_dashboard') initial.clear();
    if (
      name === 'get_dashboard' &&
      plain(result) &&
      id(input.id) &&
      plain(result.dashboard) &&
      result.dashboard.id === input.id &&
      plain(result.layout) &&
      id(result.layout.id) &&
      result.layout.id === result.dashboard.pageLayoutId &&
      Array.isArray(result.layout.tabs)
    ) {
      if (
        !result.layout.tabs.every(
          (tab) => plain(tab) && Array.isArray(tab.widgets),
        )
      )
        return;
      const widgets = result.layout.tabs.flatMap((tab) => tab.widgets);
      for (const widget of widgets) remember(widget);
    }
    if (
      name === 'get_page_layout_widget' &&
      plain(result) &&
      id(input.id) &&
      id(result.widget?.id) &&
      input.id.toLowerCase() === result.widget.id.toLowerCase()
    )
      remember(result.widget);
    if (name !== 'update_page_layout_widget' || !id(input.id)) return;
    const target = input.id.toLowerCase();
    const old = initial.get(target);
    initial.delete(target);
    if (!plain(result) || !id(result.widgetId)) return;
    if (result.widgetId.toLowerCase() !== input.id.toLowerCase())
      return { widgetIdentityMatched: false };
    remember({ id: input.id, configuration: result.configuration });
    return comparison(input, result, old);
  };
}
