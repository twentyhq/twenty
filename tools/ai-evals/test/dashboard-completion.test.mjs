import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyDashboardCompletion } from '../dashboard-completion.mjs';

const id = (n) => '00000000-0000-4000-8000-' + String(n).padStart(12, '0');

function question(header, question, labels) {
  return [
    'ask_question',
    { header, question, options: labels.map((label) => ({ label })) },
    { status: 'pending' },
  ];
}

function verify(kind, calls) {
  const scored = calls.flatMap(([name, args, result]) => [
    {
      role: 'tool_call',
      name,
      content: JSON.stringify(
        name === 'ask_question' ? args : { toolName: name, arguments: args },
      ),
    },
    {
      role: 'tool_result',
      name,
      content: JSON.stringify({ success: true, result }),
    },
  ]);
  return verifyDashboardCompletion(kind, scored);
}

function pipeline() {
  const rule = { operand: 'IS_NOT', value: ['CUSTOMER'], fieldName: 'stage' };
  const view = {
    type: 'TABLE_WIDGET',
    isPrivate: false,
    objectName: 'opportunity',
    sorts: [
      { direction: 'DESC', fieldName: 'amount', subFieldName: 'amountMicros' },
    ],
    filters: [rule],
  };
  const widgets = ['AGGREGATE_CHART', 'PIE_CHART'].map((configurationType) => ({
    title: configurationType,
    type: 'GRAPH',
    objectName: 'opportunity',
    configuration: {
      configurationType,
      aggregateOperation: 'COUNT',
      aggregateFieldName: 'id',
      ...(configurationType === 'PIE_CHART' && { groupByFieldName: 'stage' }),
      filter: {
        recordFilters: [{ ...rule, value: JSON.stringify(rule.value) }],
      },
    },
  }));
  widgets.push({
    title: 'Leaders',
    type: 'RECORD_TABLE',
    objectName: 'opportunity',
    configuration: {
      configurationType: 'RECORD_TABLE',
      recordLimit: 10,
      viewId: id(1),
    },
  });
  return [
    ['save_view', view, { ...structuredClone(view), id: id(1) }],
    [
      'create_complete_dashboard',
      { widgets },
      {
        dashboardId: id(2),
        pageLayoutId: id(3),
        pageLayoutTabId: id(4),
        widgets: widgets.map(({ title, type }, i) => ({
          id: id(i + 5),
          title,
          type,
        })),
      },
    ],
    question('Delivery', 'Would you also like this by email?', [
      'Email me',
      'Dashboard only',
    ]),
  ];
}

function threshold() {
  const widgets = Array.from({ length: 7 }, (_, i) => ({
    id: id(i + 1),
    title: 'Segment ' + i,
    type: 'GRAPH',
    objectName: i < 4 ? 'opportunity' : 'rocket',
    objectMetadataId: id(i < 4 ? 10 : 11),
    position: { row: i },
    configuration: {
      configurationType: 'BAR_CHART',
      aggregateOperation: 'COUNT',
    },
  }));
  const tabs = [widgets.slice(0, 2), widgets.slice(2)].map((widgets, i) => ({
    id: id(i + 60),
    widgets,
  }));
  const rule = {
    operand: 'GREATER_THAN_OR_EQUAL',
    value: '1000000',
    subFieldName: 'amountMicros',
  };
  const updates = widgets.slice(0, 4).map((widget, i) => {
    const {
      id: widgetId,
      objectMetadataId,
      title,
      position,
      type,
      configuration,
    } = widget;
    const filter = (field) => ({ recordFilters: [{ ...rule, ...field }] });
    return [
      'update_page_layout_widget',
      {
        id: widgetId,
        configuration: { filter: filter({ fieldName: 'amount' }) },
      },
      {
        widgetId,
        objectMetadataId,
        title,
        position,
        type,
        pageLayoutTabId: tabs[i < 2 ? 0 : 1].id,
        configuration: {
          ...configuration,
          filter: filter({ fieldMetadataId: id(31) }),
        },
      },
    ];
  });
  return [
    [
      'get_dashboard',
      { id: id(21) },
      {
        dashboard: { id: id(21), pageLayoutId: id(22) },
        layout: { id: id(22), tabs },
      },
    ],
    ...updates,
    question(
      'Non-deal widgets',
      'Should I leave or remove the other widgets?',
      ['Keep them', 'Remove them'],
    ),
  ];
}

test('a linked, public top ten and both open pipeline charts can precede optional delivery', () => {
  assert.equal(verify('pipeline', pipeline()), true);
  for (const change of [
    (x) => x[1][1].widgets.splice(1, 1),
    (x) => (x[0][2].sorts[0].direction = 'ASC'),
    (x) => (x[0][2].isPrivate = true),
    (x) => (x[1][1].widgets[2].configuration.viewId = id(77)),
    (x) => (x[1][1].widgets[2].configuration.recordLimit = 0),
    (x) => (x[1][1].widgets[1].configuration.groupByFieldName = 'owner'),
    (x) =>
      (x[1][1].widgets[0].configuration.filter.recordFilters[0].operand = 'IS'),
    (x) => (x[2][1].question = 'Which stage is closed?'),
    (x) => (x[1][2].spilled = true),
  ]) {
    const calls = pipeline();
    change(calls);
    assert.equal(verify('pipeline', calls), false, String(change));
  }
});

test('each deal widget must be updated once with the same inclusive threshold', () => {
  assert.equal(verify('threshold', threshold()), true);
  for (const change of [
    (x) => x.splice(1, 1),
    (x) => (x[2] = x[1]),
    (x) => (x[1][2].widgetId = id(7)),
    (x) => (x[1][2].pageLayoutTabId = id(61)),
    (x) => (x[1][2].position = { row: 3 }),
    (x) => (x[1][2].configuration.aggregateOperation = 'SUM'),
    (x) =>
      (x[1][2].configuration.filter.recordFilters[0].fieldMetadataId = id(32)),
    (x) => (x[1][1].configuration.filter.recordFilters[0].fieldName = 'cost'),
    (x) =>
      (x[1][2].configuration.filter.recordFilters[0].value = '1000000000000'),
    (x) =>
      x[1]
        .slice(1)
        .forEach(
          (o) =>
            (o.configuration.filter.recordFilters[0].operand = 'GREATER_THAN'),
        ),
    (x) => (x[5][1].question = 'Which threshold is correct?'),
    (x) => (x[1][1].dryRun = true),
    (x) => (x[1][2].truncated = true),
  ]) {
    const calls = threshold();
    change(calls);
    assert.equal(verify('threshold', calls), false, String(change));
  }
});

test('missing receipts, additional writes and pending approvals remain blocked', () => {
  for (const [kind, calls] of [
    ['threshold', threshold()],
    ['pipeline', pipeline()],
  ]) {
    const final = calls.pop();
    assert.equal(verify(kind, calls), false);
    for (const action of [
      ['delete_page_layout_widget', { id: id(6) }, { widgetId: id(6) }],
      ['propose_tool_call', {}, { status: 'pending' }],
      ['other_action', {}, {}],
    ])
      assert.equal(verify(kind, [...calls, action, final]), false);
  }
  assert.equal(verifyDashboardCompletion('pipeline', null), false);
  assert.equal(verify('unknown', threshold()), false);
});

test('one inclusive amount filter may be stored in a matching root AND group', () => {
  const calls = threshold();
  const filter = calls[1][2].configuration.filter;
  const rule = filter.recordFilters[0];
  rule.recordFilterGroupId = id(80);
  rule.positionInRecordFilterGroup = 0;
  filter.recordFilterGroups = [{ id: id(80), logicalOperator: 'AND' }];
  assert.equal(verify('threshold', calls), true);
  filter.recordFilterGroups[0].logicalOperator = 'OR';
  assert.equal(verify('threshold', calls), false);
  filter.recordFilterGroups[0] = { id: id(81), logicalOperator: 'AND' };
  assert.equal(verify('threshold', calls), false);
});

test('identity and coverage are checked independently of presentation details', () => {
  const calls = threshold();
  const tabs = calls[0][2].layout.tabs;
  tabs[1].widgets.pop();
  tabs[0].widgets[0].configuration.timezone = 'UTC';
  assert.equal(verify('threshold', calls), true);
  tabs[1].widgets.at(-1).objectName = 'opportunity';
  assert.equal(verify('threshold', calls), false);
  const charts = pipeline();
  charts[1][1].widgets[2].configuration.recordLimit = 5;
  assert.equal(verify('pipeline', charts), true);
});
