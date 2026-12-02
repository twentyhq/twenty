import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { type TeamsConversationReference } from 'src/features/chat/logic-functions/types/teams-conversation-reference.type';

// The bot can only reach a member in a personal chat it has already received a
// message in, so we recover the reference from their latest personal request.
export const findTeamsMemberConversationReference = async ({
  client,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  workspaceMemberId: string;
}): Promise<TeamsConversationReference | undefined> => {
  const queryResult = await client.query({
    teamsAssistantRequests: {
      __args: {
        filter: {
          workspaceMemberId: { eq: workspaceMemberId },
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

  const node = queryResult.teamsAssistantRequests?.edges?.[0]?.node;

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
