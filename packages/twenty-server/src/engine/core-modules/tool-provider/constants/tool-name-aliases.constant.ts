import { type ToolNameAlias } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';
import { createViewToSaveViewArguments } from 'src/engine/core-modules/tool-provider/utils/create-view-to-save-view-arguments.util';
import { addToolArguments } from 'src/engine/core-modules/tool-provider/utils/add-tool-arguments.util';
import { omitToolArguments } from 'src/engine/core-modules/tool-provider/utils/omit-tool-arguments.util';
import { renameToolArgument } from 'src/engine/core-modules/tool-provider/utils/rename-tool-argument.util';
import { relationFieldsToCreateFieldsArguments } from 'src/engine/core-modules/tool-provider/utils/relation-fields-to-create-fields-arguments.util';
import { toSaveRoleArguments } from 'src/engine/core-modules/tool-provider/utils/to-save-role-arguments.util';
import { wrapToolArgumentsInArray } from 'src/engine/core-modules/tool-provider/utils/wrap-tool-arguments-in-array.util';

const VIEW_CHILDREN_LIST_ALIAS: ToolNameAlias = {
  toolName: 'get_view',
  toToolArguments: renameToolArgument({ fromKey: 'viewId', toKey: 'id' }),
};

const SAVE_ROLE_ALIAS: ToolNameAlias = {
  toolName: 'save_role',
  toToolArguments: toSaveRoleArguments,
};

const renameCampaignIdToId = renameToolArgument({
  fromKey: 'campaignId',
  toKey: 'id',
});

// Old names of renamed tools; drop each entry one release after its rename
export const TOOL_NAME_ALIASES: Readonly<Record<string, ToolNameAlias>> = {
  get_views: 'list_views',
  get_view_fields: VIEW_CHILDREN_LIST_ALIAS,
  get_view_filters: VIEW_CHILDREN_LIST_ALIAS,
  get_view_sorts: VIEW_CHILDREN_LIST_ALIAS,
  list_view_fields: VIEW_CHILDREN_LIST_ALIAS,
  list_view_filters: VIEW_CHILDREN_LIST_ALIAS,
  list_view_sorts: VIEW_CHILDREN_LIST_ALIAS,
  upsert_complete_view: 'save_view',
  update_view: 'save_view',
  create_view: {
    toolName: 'save_view',
    toToolArguments: createViewToSaveViewArguments,
  },
  get_validation_rules: 'list_validation_rules',
  add_page_layout_tab: 'create_page_layout_tab',
  add_page_layout_widget: 'create_page_layout_widget',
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
  list_logic_function_tools: 'list_workflow_logic_functions',
  inspect_front_component: 'get_front_component_draft',
  find_connected_accounts: 'list_connected_accounts',
  create_role: SAVE_ROLE_ALIAS,
  update_role: SAVE_ROLE_ALIAS,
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
