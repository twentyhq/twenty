const VIEW_CHILD_TOOL_REPLACEMENT =
  'Read the view with get_view, edit its fields, filters or sorts, then send the edited lists back with save_view.';

// Removed tools with no argument mapping; drop each entry one release after its removal
export const RETIRED_TOOL_REPLACEMENTS: ReadonlyMap<string, string> = new Map([
  ...[
    'create_view_field',
    'create_view_fields',
    'create_many_view_fields',
    'update_view_field',
    'update_view_fields',
    'update_many_view_fields',
    'delete_view_field',
    'create_view_filter',
    'create_view_filters',
    'create_many_view_filters',
    'update_view_filter',
    'delete_view_filter',
    'create_view_sort',
    'create_view_sorts',
    'create_many_view_sorts',
    'update_view_sort',
    'delete_view_sort',
  ].map((toolName): [string, string] => [
    toolName,
    VIEW_CHILD_TOOL_REPLACEMENT,
  ]),
  [
    'update_page_layout_widget_view',
    "Call save_view with the widget's viewId.",
  ],
]);
