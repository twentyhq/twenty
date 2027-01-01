import { type RolePermissionGrants } from 'twenty-shared/application';

import { type AiPermissionsApplication } from '@/ai/permissions/types/AiPermissionsApplication';
import { buildAiPermissionsApplication } from '@/ai/permissions/utils/buildAiPermissionsApplication';
import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useFindManyMcpServers } from '@/mcp-servers/hooks/useFindManyMcpServers';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useAiPermissionsApplications = (
  grants: RolePermissionGrants,
): AiPermissionsApplication[] => {
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const logicFunctions = useAtomStateValue(logicFunctionsSelector);
  const { mcpServers } = useFindManyMcpServers();
  const permissionFlags = useSettingsPermissionFlags();

  return getPermissionApplications(currentWorkspace).map((application) =>
    buildAiPermissionsApplication({
      application,
      grants,
      permissionFlags,
      logicFunctions,
      mcpServers,
    }),
  );
};
