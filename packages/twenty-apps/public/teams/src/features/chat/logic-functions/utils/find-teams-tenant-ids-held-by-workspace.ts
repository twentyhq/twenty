import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { buildTeamsConnectedAccountTenantKvKey } from 'src/features/chat/logic-functions/utils/build-teams-connected-account-tenant-kv-key';
import { isTeamsTenantHeldByWorkspace } from 'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace';
import { isWorkingTeamsWorkspaceConnection } from 'src/features/chat/logic-functions/utils/is-working-teams-workspace-connection';
import { listTeamsConnections } from 'src/features/transcripts/logic-functions/utils/list-teams-connections';

export const findTeamsTenantIdsHeldByWorkspace = async ({
  workspaceId,
}: {
  workspaceId: string;
}): Promise<string[]> => {
  const workspaceConnections = (await listTeamsConnections()).filter(
    isWorkingTeamsWorkspaceConnection,
  );

  const connectedTenantIds = await Promise.all(
    workspaceConnections.map((connection) =>
      kv.get<string>(buildTeamsConnectedAccountTenantKvKey(connection.id)),
    ),
  );

  const tenantIds = [...new Set(connectedTenantIds.filter(isNonEmptyString))];

  const tenantHeldResults = await Promise.all(
    tenantIds.map((tenantId) =>
      isTeamsTenantHeldByWorkspace({ tenantId, workspaceId }),
    ),
  );

  return tenantIds.filter((_, index) => tenantHeldResults[index]);
};
