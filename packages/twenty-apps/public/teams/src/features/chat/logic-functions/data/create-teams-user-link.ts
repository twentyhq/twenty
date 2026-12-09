import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type TeamsUserLinkSource } from 'src/features/chat/logic-functions/types/teams-user-link-source.type';

export const createTeamsUserLink = async ({
  client,
  name,
  email,
  teamsTenantId,
  teamsUserAadObjectId,
  workspaceMemberId,
  source,
  personalServiceUrl,
  personalConversationId,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  name?: string;
  email?: string;
  teamsTenantId: string;
  teamsUserAadObjectId: string;
  workspaceMemberId: string;
  source: TeamsUserLinkSource;
  personalServiceUrl?: string;
  personalConversationId?: string;
}): Promise<void> => {
  await client.mutation({
    createTeamsUserLink: {
      __args: {
        data: {
          name,
          email,
          teamsTenantId,
          teamsUserAadObjectId,
          workspaceMemberId,
          source,
          personalServiceUrl,
          personalConversationId,
        },
      },
      id: true,
    },
  });
};
