import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';
import { isTeamsTenantHeldByWorkspace } from 'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace';

type TeamsUserIdentity = {
  teamsTenantId: string;
  teamsUserAadObjectId: string;
};

const findTeamsUserIdentitiesLinkedToMember = async ({
  client,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
}): Promise<TeamsUserIdentity[]> => {
  const linksResult = await client.query({
    teamsUserLinks: {
      __args: {
        filter: { workspaceMemberId: { eq: workspaceMemberId } },
      },
      edges: { node: { teamsTenantId: true, teamsUserAadObjectId: true } },
    },
  });

  const identities: TeamsUserIdentity[] = [];

  for (const edge of linksResult.teamsUserLinks?.edges ?? []) {
    const teamsTenantId = edge?.node?.teamsTenantId;
    const teamsUserAadObjectId = edge?.node?.teamsUserAadObjectId;

    if (
      isNonEmptyString(teamsTenantId) &&
      isNonEmptyString(teamsUserAadObjectId)
    ) {
      identities.push({ teamsTenantId, teamsUserAadObjectId });
    }
  }

  return identities;
};

const filterIdentitiesOfTenantsHeldByWorkspace = async ({
  identities,
  workspaceId,
}: {
  identities: TeamsUserIdentity[];
  workspaceId: string;
}): Promise<TeamsUserIdentity[]> => {
  const tenantIds = [
    ...new Set(identities.map((identity) => identity.teamsTenantId)),
  ];

  const heldTenantIds = new Set(
    (
      await Promise.all(
        tenantIds.map(async (tenantId) =>
          (await isTeamsTenantHeldByWorkspace({ tenantId, workspaceId }))
            ? tenantId
            : undefined,
        ),
      )
    ).filter(isNonEmptyString),
  );

  return identities.filter((identity) =>
    heldTenantIds.has(identity.teamsTenantId),
  );
};

// Requests keep the member they were made by, so current links pick the accounts.
export const findTeamsMemberConversationReference = async ({
  client,
  workspaceMemberId,
  workspaceId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
  workspaceId: string;
}): Promise<TeamsConversationReference | undefined> => {
  const reachableIdentities = await filterIdentitiesOfTenantsHeldByWorkspace({
    identities: await findTeamsUserIdentitiesLinkedToMember({
      client,
      workspaceMemberId,
    }),
    workspaceId,
  });

  if (!isNonEmptyArray(reachableIdentities)) {
    return undefined;
  }

  const requestsResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        filter: {
          and: [
            { teamsConversationType: { eq: TEAMS_PERSONAL_CONVERSATION_TYPE } },
            {
              or: reachableIdentities.map(
                ({ teamsTenantId, teamsUserAadObjectId }) => ({
                  teamsTenantId: { eq: teamsTenantId },
                  teamsUserAadObjectId: { eq: teamsUserAadObjectId },
                }),
              ),
            },
          ],
        },
        orderBy: [{ createdAt: 'DescNullsLast' }],
        first: 1,
      },
      edges: {
        node: { teamsServiceUrl: true, teamsConversationId: true },
      },
    },
  });

  const node = requestsResult.teamsAssistantRequests?.edges?.[0]?.node;

  if (
    !isNonEmptyString(node?.teamsServiceUrl) ||
    !isNonEmptyString(node?.teamsConversationId)
  ) {
    return undefined;
  }

  return {
    serviceUrl: node.teamsServiceUrl,
    conversationId: node.teamsConversationId,
  };
};
