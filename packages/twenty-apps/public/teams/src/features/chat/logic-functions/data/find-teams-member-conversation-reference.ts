import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';
import { isTeamsTenantHeldByWorkspace } from 'src/features/chat/logic-functions/utils/is-teams-tenant-held-by-workspace';

type TeamsUserLinkForMember = {
  teamsTenantId: string;
  teamsUserAadObjectId: string | undefined;
  personalServiceUrl: string | undefined;
  personalConversationId: string | undefined;
};

const findTeamsUserLinksForMember = async ({
  client,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
}): Promise<TeamsUserLinkForMember[]> => {
  const linksResult = await client.query({
    teamsUserLinks: {
      __args: {
        filter: { workspaceMemberId: { eq: workspaceMemberId } },
        orderBy: [{ updatedAt: 'DescNullsLast' }],
      },
      edges: {
        node: {
          teamsTenantId: true,
          teamsUserAadObjectId: true,
          personalServiceUrl: true,
          personalConversationId: true,
        },
      },
    },
  });

  const links: TeamsUserLinkForMember[] = [];

  for (const edge of linksResult.teamsUserLinks?.edges ?? []) {
    const teamsTenantId = edge?.node?.teamsTenantId;

    if (isNonEmptyString(teamsTenantId)) {
      links.push({
        teamsTenantId,
        teamsUserAadObjectId: edge?.node?.teamsUserAadObjectId ?? undefined,
        personalServiceUrl: edge?.node?.personalServiceUrl ?? undefined,
        personalConversationId: edge?.node?.personalConversationId ?? undefined,
      });
    }
  }

  return links;
};

const filterLinksOfTenantsHeldByWorkspace = async ({
  links,
  workspaceId,
}: {
  links: TeamsUserLinkForMember[];
  workspaceId: string;
}): Promise<TeamsUserLinkForMember[]> => {
  const tenantIds = [...new Set(links.map((link) => link.teamsTenantId))];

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

  return links.filter((link) => heldTenantIds.has(link.teamsTenantId));
};

const findStoredPersonalReference = (
  links: TeamsUserLinkForMember[],
): TeamsConversationReference | undefined => {
  for (const { personalServiceUrl, personalConversationId } of links) {
    if (
      isNonEmptyString(personalServiceUrl) &&
      isNonEmptyString(personalConversationId)
    ) {
      return {
        serviceUrl: personalServiceUrl,
        conversationId: personalConversationId,
      };
    }
  }

  return undefined;
};

const findLatestPersonalRequestReference = async ({
  client,
  links,
}: {
  client: Pick<CoreApiClient, 'query'>;
  links: TeamsUserLinkForMember[];
}): Promise<TeamsConversationReference | undefined> => {
  const identities = links.filter(
    (link): link is TeamsUserLinkForMember & { teamsUserAadObjectId: string } =>
      isNonEmptyString(link.teamsUserAadObjectId),
  );

  if (!isNonEmptyArray(identities)) {
    return undefined;
  }

  const requestsResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        filter: {
          and: [
            { teamsConversationType: { eq: TEAMS_PERSONAL_CONVERSATION_TYPE } },
            {
              or: identities.map(({ teamsTenantId, teamsUserAadObjectId }) => ({
                teamsTenantId: { eq: teamsTenantId },
                teamsUserAadObjectId: { eq: teamsUserAadObjectId },
              })),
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

export const findTeamsMemberConversationReference = async ({
  client,
  workspaceMemberId,
  workspaceId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
  workspaceId: string;
}): Promise<TeamsConversationReference | undefined> => {
  const reachableLinks = await filterLinksOfTenantsHeldByWorkspace({
    links: await findTeamsUserLinksForMember({ client, workspaceMemberId }),
    workspaceId,
  });

  if (!isNonEmptyArray(reachableLinks)) {
    return undefined;
  }

  return (
    findStoredPersonalReference(reachableLinks) ??
    (await findLatestPersonalRequestReference({
      client,
      links: reachableLinks,
    }))
  );
};
