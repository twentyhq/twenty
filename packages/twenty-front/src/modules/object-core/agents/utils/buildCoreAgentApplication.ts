import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { getLogicFunctionLabel } from '@/logic-functions/utils/getLogicFunctionLabel';
import { getMcpServerToolLabel } from '@/mcp-servers/utils/getMcpServerToolLabel';
import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { type FindManyMcpServersQuery } from '~/generated-metadata/graphql';

export const buildCoreAgentApplication = ({
  application,
  role,
  permissionFlags,
  logicFunctions,
  mcpServers,
}: {
  application: PermissionApplication;
  role: RoleManifest;
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  logicFunctions: LogicFunction[];
  mcpServers: FindManyMcpServersQuery['mcpServers'];
}): CoreAgentApplication => {
  const permissions = getRolePermissionFlags({
    permissionFlags,
    role,
    applicationId: application.id,
  });

  return {
    ...application,
    access: getRoleApplicationAccess({ role, application }),
    permissions,
    grantedPermissionCount: getGrantedPermissionFlagCount({
      role,
      permissions,
    }),
    logicFunctions: logicFunctions
      .filter(
        ({ applicationId, toolTriggerSettings }) =>
          applicationId === application.id && isDefined(toolTriggerSettings),
      )
      .map((logicFunction) => ({
        id: logicFunction.id,
        label: getLogicFunctionLabel(logicFunction),
      })),
    mcpServers: mcpServers
      .filter(
        ({ applicationId, isActive }) =>
          applicationId === application.id && isActive,
      )
      .map(({ id, label, tools }) => ({
        id,
        label,
        tools: tools.map((tool) => ({
          name: tool.name,
          label: getMcpServerToolLabel(tool),
        })),
      })),
  };
};
