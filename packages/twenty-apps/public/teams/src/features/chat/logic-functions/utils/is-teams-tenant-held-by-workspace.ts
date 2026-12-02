import { kv } from 'twenty-sdk/logic-function';

import { buildTeamsTenantKvKey } from 'src/features/chat/logic-functions/utils/build-teams-tenant-kv-key';

export const isTeamsTenantHeldByWorkspace = async ({
  tenantId,
  workspaceId,
}: {
  tenantId: string;
  workspaceId: string;
}): Promise<boolean> =>
  (await kv.get<string>(buildTeamsTenantKvKey(tenantId), {
    scope: 'SERVER',
  })) === workspaceId;
