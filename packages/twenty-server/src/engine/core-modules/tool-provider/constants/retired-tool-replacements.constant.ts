const VIEW_CHILD_TOOL_REPLACEMENT =
  'Read the view with get_view, edit its fields, filters or sorts, then send the edited lists back with save_view.';

const ROLE_PART_TOOL_REPLACEMENT =
  'Read the role with list_roles (roleId), then call save_role with its id and what to change. Objects, fields and permission flags left out are kept, so list the ones to remove or reset too.';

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
  ...[
    'set_object_permissions',
    'upsert_object_permissions',
    'set_permission_flags',
    'upsert_permission_flags',
    'set_row_level_permission_rules',
    'upsert_row_level_permission_rules',
    'upsert_field_permissions',
  ].map((toolName): [string, string] => [toolName, ROLE_PART_TOOL_REPLACEMENT]),
]);
