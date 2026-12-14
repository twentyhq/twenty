export const SAVE_PAGE_LAYOUT_TOOL_DESCRIPTION = `Create a dashboard, or change any page layout (dashboard or record page): its name, tabs and widgets, in one call.

Read the layout with get_page_layout first, then send what should change:
- Omit id to create a dashboard (name required). Pass a page layout id or dashboard id to update.
- tabs is the full list of tabs in display order: a tab left out is removed, a tab without id is created. Omit tabs to keep them as they are.
- A tab's widgets is its full list: a widget left out is removed, a widget without id is created. Omit widgets to keep the tab's widgets. A widget id from another tab moves the widget.
- Items with an id keep every property you omit, including configuration keys you leave out.
- Use dryRun: true to check the result and see what would be created, updated and removed.
Removing an app's tab or widget on a record page only hides it; reset_page_layout brings it back. Record-page changes apply to every record of that object.

POSITIONS: match the tab's layoutMode. GRID (dashboards): { layoutMode: "GRID", row, column, rowSpan, columnSpan } on 12 columns (full width 12, half 6, third 4; KPIs rowSpan 2-4, charts 6-8). VERTICAL_LIST (record pages): { layoutMode: "VERTICAL_LIST", index }.

NAMES: pass objectName on a widget and the *FieldName keys in configuration (aggregateFieldName, primaryAxisGroupByFieldName, secondaryAxisGroupByFieldName, groupByFieldName, fieldName); they resolve server-side. UUID keys still work.

WIDGETS (type, then configuration):
1. GRAPH, AGGREGATE_CHART (KPI): { configurationType: "AGGREGATE_CHART", aggregateFieldName: "amount", aggregateOperation: "SUM" }
2. GRAPH, BAR_CHART: adds primaryAxisGroupByFieldName and layout "VERTICAL" | "HORIZONTAL". Group by a relation without a subfield to group by the related record; composite fields (address) need a subfield (primaryAxisGroupBySubFieldName: "addressCity").
3. GRAPH, LINE_CHART: adds primaryAxisGroupByFieldName (usually a date).
4. GRAPH, PIE_CHART: adds groupByFieldName.
   Aggregations: COUNT, SUM, AVG, MIN, MAX, COUNT_EMPTY, COUNT_NOT_EMPTY.
   Chart filter: configuration.filter { recordFilters: [{ fieldName, operand, value, subFieldName? }] }, ANDed; recordFilterGroups with logicalOperator AND/OR for more. Relative dates: operand "IS_RELATIVE", value "PAST_7_DAY" | "THIS_1_MONTH" | "NEXT_3_WEEK"; IS_IN_PAST, IS_IN_FUTURE, IS_TODAY take no value. SELECT, MULTI_SELECT and RELATION values are JSON array strings ('["WON"]'); CURRENCY uses the major unit with subFieldName "amountMicros".
5. IFRAME: { configurationType: "IFRAME", url }
6. STANDALONE_RICH_TEXT: { configurationType: "STANDALONE_RICH_TEXT", body: { markdown } }
7. RECORD_TABLE: a live record list. First create a dedicated view with upsert_complete_view, type TABLE_WIDGET (or KANBAN_WIDGET, LIST_WIDGET, CALENDAR_WIDGET), then pass objectName and { configurationType: "RECORD_TABLE", viewId }. Never reuse a record index view. Size about rowSpan 8-10, columnSpan 12.
8. FRONT_COMPONENT: { configurationType: "FRONT_COMPONENT", frontComponentId } for a saved component available on this layout (list_front_components). Place it only when asked.
9. TASKS (record pages of objects with a taskTargets relation): { configurationType: "TASKS" } shows the open record's tasks.
10. FIELD (record pages): { configurationType: "FIELD", fieldName, fieldDisplayMode }. For related records, fieldDisplayMode "TABLE" on a relation field creates a table scoped to the open record, with default columns.
11. FIELDS (record pages): a group of fields. Create a FIELDS_WIDGET view on the page's object first, then { configurationType: "FIELDS", viewId }.`;
