import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { type TeamsUserLinkSource } from 'src/features/chat/logic-functions/types/teams-user-link-source.type';

export const updateTeamsUserLink = async ({
  client,
  id,
  workspaceMemberId,
  name,
  email,
  source,
  personalServiceUrl,
  personalConversationId,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  id: string;
  workspaceMemberId?: string;
  name?: string;
  email?: string;
  source?: TeamsUserLinkSource;
  personalServiceUrl?: string;
  personalConversationId?: string;
}): Promise<void> => {
  await client.mutation({
    updateTeamsUserLink: {
      __args: {
        id,
        data: {
          ...(isNonEmptyString(workspaceMemberId) ? { workspaceMemberId } : {}),
          ...(isNonEmptyString(name) ? { name } : {}),
          ...(isNonEmptyString(email) ? { email } : {}),
          ...(isDefined(source) ? { source } : {}),
          ...(isNonEmptyString(personalServiceUrl)
            ? { personalServiceUrl }
            : {}),
          ...(isNonEmptyString(personalConversationId)
            ? { personalConversationId }
            : {}),
        },
      },
      id: true,
    },
  });
};
