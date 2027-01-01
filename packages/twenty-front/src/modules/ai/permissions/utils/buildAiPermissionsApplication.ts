import { type RolePermissionGrants } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type PermissionApplication } from '@/applications/types/PermissionApplication';
import { type LogicFunction } from '@/logic-functions/types/LogicFunction';
import { getLogicFunctionLabel } from '@/logic-functions/utils/getLogicFunctionLabel';
import { getMcpServerToolLabel } from '@/mcp-servers/utils/getMcpServerToolLabel';
import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getApplicationPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getApplicationPermissionFlags';
import { type FindManyMcpServersQuery } from '~/generated-metadata/graphql';

export const buildAiPermissionsApplication = ({
  application,
  grants,
  permissionFlags,
  logicFunctions,
  mcpServers,
}: {
  application: PermissionApplication;
  grants: RolePermissionGrants;
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  logicFunctions: LogicFunction[];
  mcpServers: FindManyMcpServersQuery['mcpServers'];
}): AiPermissionsApplication => {
  const permissions = getApplicationPermissionFlags({
    permissionFlags,
    applicationId: application.id,
  }).filter(({ isRelevantForAgents }) => isRelevantForAgents);

  return {
    ...application,
    access: getRoleApplicationAccess({ role: grants, application }),
    permissions,
    grantedPermissionCount: getGrantedPermissionFlagCount({
      role: grants,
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
