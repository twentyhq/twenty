import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { getLogicFunctionLabel } from '@/logic-functions/utils/getLogicFunctionLabel';
import { useFindManyMcpServers } from '@/mcp-servers/hooks/useFindManyMcpServers';
import { getMcpServerToolLabel } from '@/mcp-servers/utils/getMcpServerToolLabel';
import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { getGrantedPermissionFlagCount } from '@/settings/roles/role-permissions/permission-flags/utils/getGrantedPermissionFlagCount';
import { getRolePermissionFlags } from '@/settings/roles/role-permissions/permission-flags/utils/getRolePermissionFlags';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useCoreAgentApplications = (
  role: RoleManifest | undefined,
): CoreAgentApplication[] => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const logicFunctions = useAtomStateValue(logicFunctionsSelector);
  const { mcpServers } = useFindManyMcpServers();
  const permissionFlags = useSettingsPermissionFlags();

  if (!isDefined(role)) {
    return [];
  }

  return getPermissionApplications(currentWorkspace).map((application) => {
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
  });
};
