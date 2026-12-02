import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';

// Requests keep the member they were matched to at the time, so the member's
// current links decide which Teams accounts may receive their messages.
export const findTeamsMemberConversationReference = async ({
  client,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
}): Promise<TeamsConversationReference | undefined> => {
  const linksResult = await client.query({
    teamsUserLinks: {
      __args: {
        filter: { workspaceMemberId: { eq: workspaceMemberId } },
      },
      edges: { node: { teamsUserAadObjectId: true } },
    },
  });

  const linkedTeamsUserAadObjectIds: string[] = [];

  for (const edge of linksResult.teamsUserLinks?.edges ?? []) {
    const teamsUserAadObjectId = edge?.node?.teamsUserAadObjectId;

    if (isNonEmptyString(teamsUserAadObjectId)) {
      linkedTeamsUserAadObjectIds.push(teamsUserAadObjectId);
    }
  }

  if (!isNonEmptyArray(linkedTeamsUserAadObjectIds)) {
    return undefined;
  }

  const requestsResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        filter: {
          teamsUserAadObjectId: { in: linkedTeamsUserAadObjectIds },
          teamsConversationType: { eq: TEAMS_PERSONAL_CONVERSATION_TYPE },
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
