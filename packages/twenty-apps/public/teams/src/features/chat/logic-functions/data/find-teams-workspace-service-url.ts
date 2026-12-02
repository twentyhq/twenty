import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { isTeamsTenantHeldByWorkspace } from 'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace';
import { normalizeTeamsServiceUrl } from 'src/features/chat/logic-functions/utils/normalize-teams-service-url';

// Enough recent requests to skip ones from tenants the workspace has released.
const SERVICE_URL_LOOKUP_LIMIT = 20;

export const findTeamsWorkspaceServiceUrl = async ({
  client,
  workspaceId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceId: string;
}): Promise<string | undefined> => {
  const requestsResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        orderBy: [{ createdAt: 'DescNullsLast' }],
        first: SERVICE_URL_LOOKUP_LIMIT,
      },
      edges: {
        node: { teamsServiceUrl: true, teamsTenantId: true },
      },
    },
  });

  for (const edge of requestsResult.teamsAssistantRequests?.edges ?? []) {
    const teamsServiceUrl = edge?.node?.teamsServiceUrl;
    const teamsTenantId = edge?.node?.teamsTenantId;

    if (
      isNonEmptyString(teamsServiceUrl) &&
      isNonEmptyString(teamsTenantId) &&
      (await isTeamsTenantHeldByWorkspace({
        tenantId: teamsTenantId,
        workspaceId,
      }))
    ) {
      return normalizeTeamsServiceUrl(teamsServiceUrl);
    }
  }

  return undefined;
};
