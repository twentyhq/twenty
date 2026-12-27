import { type RoleManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { getPermissionApplications } from '@/applications/utils/getPermissionApplications';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { logicFunctionsSelector } from '@/logic-functions/states/logicFunctionsSelector';
import { useFindManyMcpServers } from '@/mcp-servers/hooks/useFindManyMcpServers';
import { type CoreAgentApplication } from '@/object-core/agents/types/CoreAgentApplication';
import { buildCoreAgentApplication } from '@/object-core/agents/utils/buildCoreAgentApplication';
import { useSettingsPermissionFlags } from '@/settings/roles/role-permissions/permission-flags/hooks/useSettingsPermissionFlags';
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

  return getPermissionApplications(currentWorkspace).map((application) =>
    buildCoreAgentApplication({
      application,
      role,
      permissionFlags,
      logicFunctions,
      mcpServers,
    }),
  );
};
