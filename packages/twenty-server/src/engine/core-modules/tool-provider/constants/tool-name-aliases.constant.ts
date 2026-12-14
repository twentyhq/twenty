import { type ToolNameAlias } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';
import { addToolArguments } from 'src/engine/core-modules/tool-provider/utils/add-tool-arguments.util';
import { omitToolArguments } from 'src/engine/core-modules/tool-provider/utils/omit-tool-arguments.util';
import { renameToolArgument } from 'src/engine/core-modules/tool-provider/utils/rename-tool-argument.util';
import { relationFieldsToCreateFieldsArguments } from 'src/engine/core-modules/tool-provider/utils/relation-fields-to-create-fields-arguments.util';
import { wrapToolArgumentsInArray } from 'src/engine/core-modules/tool-provider/utils/wrap-tool-arguments-in-array.util';

const renameCampaignIdToId = renameToolArgument({
  fromKey: 'campaignId',
  toKey: 'id',
});

// Old names of renamed tools; drop each entry one release after its rename
export const TOOL_NAME_ALIASES: Readonly<Record<string, ToolNameAlias>> = {
  get_views: 'list_views',
  get_view_fields: 'list_view_fields',
  get_view_filters: 'list_view_filters',
  get_view_sorts: 'list_view_sorts',
  get_validation_rules: 'list_validation_rules',
  create_complete_dashboard: {
    toolName: 'save_page_layout',
    toToolArguments: (toolArguments) =>
      addToolArguments({ type: 'DASHBOARD' })(
        renameToolArgument({ fromKey: 'title', toKey: 'name' })(toolArguments),
      ),
  },
  duplicate_dashboard: 'duplicate_page_layout',
  list_dashboards: {
    toolName: 'list_page_layouts',
    toToolArguments: addToolArguments({ type: 'DASHBOARD' }),
  },
  list_record_page_layouts: {
    toolName: 'list_page_layouts',
    toToolArguments: addToolArguments({ type: 'RECORD_PAGE' }),
  },
  get_dashboard: 'get_page_layout',
  get_page_layout_widget: {
    toolName: 'get_widget_data',
    toToolArguments: renameToolArgument({ fromKey: 'id', toKey: 'widgetId' }),
  },
  find_campaign_suppressions: 'list_campaign_suppressions',
  preview_campaign_send: {
    toolName: 'send_campaign',
    toToolArguments: (toolArguments) =>
      addToolArguments({ dryRun: true })(renameCampaignIdToId(toolArguments)),
  },
  send_campaign_test: {
    toolName: 'send_campaign',
    toToolArguments: (toolArguments) =>
      addToolArguments({ dryRun: false })(renameCampaignIdToId(toolArguments)),
  },
  list_object_metadata_names: 'get_workspace_schema',
  get_object_metadata: 'list_objects',
  create_object_metadata: {
    toolName: 'create_objects',
    toToolArguments: wrapToolArgumentsInArray('objects'),
  },
  create_many_object_metadata: 'create_objects',
  update_object_metadata: {
    toolName: 'update_objects',
    toToolArguments: wrapToolArgumentsInArray('objects'),
  },
  update_many_object_metadata: 'update_objects',
  delete_object_metadata: 'delete_object',
  get_field_metadata: 'list_fields',
  create_field_metadata: {
    toolName: 'create_fields',
    toToolArguments: wrapToolArgumentsInArray('fields'),
  },
  create_many_field_metadata: 'create_fields',
  create_many_relation_fields: {
    toolName: 'create_fields',
    toToolArguments: relationFieldsToCreateFieldsArguments,
  },
  update_field_metadata: {
    toolName: 'update_fields',
    toToolArguments: wrapToolArgumentsInArray('fields'),
  },
  update_many_field_metadata: 'update_fields',
  delete_field_metadata: 'delete_field',
  create_view_field: {
    toolName: 'create_view_fields',
    toToolArguments: wrapToolArgumentsInArray('viewFields'),
  },
  create_many_view_fields: 'create_view_fields',
  update_view_field: {
    toolName: 'update_view_fields',
    toToolArguments: wrapToolArgumentsInArray('viewFields'),
  },
  update_many_view_fields: 'update_view_fields',
  create_view_filter: {
    toolName: 'create_view_filters',
    toToolArguments: wrapToolArgumentsInArray('viewFilters'),
  },
  create_many_view_filters: {
    toolName: 'create_view_filters',
    toToolArguments: renameToolArgument({
      fromKey: 'filters',
      toKey: 'viewFilters',
    }),
  },
  create_view_sort: {
    toolName: 'create_view_sorts',
    toToolArguments: wrapToolArgumentsInArray('viewSorts'),
  },
  create_many_view_sorts: {
    toolName: 'create_view_sorts',
    toToolArguments: renameToolArgument({
      fromKey: 'sorts',
      toKey: 'viewSorts',
    }),
  },
  list_logic_function_tools: 'list_workflow_logic_functions',
  inspect_front_component: 'get_front_component_draft',
  find_connected_accounts: 'list_connected_accounts',
  upsert_object_permissions: 'set_object_permissions',
  upsert_row_level_permission_rules: 'set_row_level_permission_rules',
  upsert_permission_flags: 'set_permission_flags',
  create_complete_workflow: {
    toolName: 'save_workflow',
    toToolArguments: omitToolArguments(['description']),
  },
  get_workflow_current_version: 'get_workflow',
  validate_workflow: 'get_workflow',
  activate_workflow_version: {
    toolName: 'update_workflow',
    toToolArguments: addToolArguments({ status: 'ACTIVE' }),
  },
  deactivate_workflow_version: {
    toolName: 'update_workflow',
    toToolArguments: addToolArguments({ status: 'DEACTIVATED' }),
  },
  run_workflow_version: 'run_workflow',
};
