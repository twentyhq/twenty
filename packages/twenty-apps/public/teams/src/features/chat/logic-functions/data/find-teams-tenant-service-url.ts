import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

export const findTeamsTenantServiceUrl = async ({
  client,
  tenantId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  tenantId: string;
}): Promise<string | undefined> => {
  const queryResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        filter: { teamsTenantId: { eq: tenantId } },
        orderBy: [{ createdAt: 'DescNullsLast' }],
        first: 1,
      },
      edges: { node: { teamsServiceUrl: true } },
    },
  });

  const serviceUrl =
    queryResult.teamsAssistantRequests?.edges?.[0]?.node?.teamsServiceUrl;

  return isNonEmptyString(serviceUrl) ? serviceUrl : undefined;
};
