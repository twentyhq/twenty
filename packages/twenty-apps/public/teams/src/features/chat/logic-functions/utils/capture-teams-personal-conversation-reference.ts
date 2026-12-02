import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_PERSONAL_CONVERSATION_TYPE } from 'src/features/chat/logic-functions/constants/teams-personal-conversation-type';
import { findTeamsUserLink } from 'src/features/chat/logic-functions/data/find-teams-user-link';
import { updateTeamsUserLink } from 'src/features/chat/logic-functions/data/update-teams-user-link';
import { normalizeTeamsServiceUrl } from 'src/features/chat/logic-functions/utils/normalize-teams-service-url';

// Only a 1:1 conversation can stand in as the member personal DM; a channel or
// groupChat reference would misdeliver later direct messages.
export const captureTeamsPersonalConversationReference = async ({
  client,
  teamsTenantId,
  teamsUserAadObjectId,
  conversationType,
  serviceUrl,
  conversationId,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  teamsTenantId: string;
  teamsUserAadObjectId: string | undefined;
  conversationType: string;
  serviceUrl: string;
  conversationId: string;
}): Promise<void> => {
  if (
    conversationType !== TEAMS_PERSONAL_CONVERSATION_TYPE ||
    !isNonEmptyString(teamsTenantId) ||
    !isNonEmptyString(teamsUserAadObjectId) ||
    !isNonEmptyString(serviceUrl) ||
    !isNonEmptyString(conversationId)
  ) {
    return;
  }

  const normalizedServiceUrl = normalizeTeamsServiceUrl(serviceUrl);

  const existingLink = await findTeamsUserLink({
    client,
    teamsTenantId,
    teamsUserAadObjectId,
  });

  if (!isDefined(existingLink)) {
    return;
  }

  if (
    existingLink.personalServiceUrl === normalizedServiceUrl &&
    existingLink.personalConversationId === conversationId
  ) {
    return;
  }

  await updateTeamsUserLink({
    client,
    id: existingLink.id,
    personalServiceUrl: normalizedServiceUrl,
    personalConversationId: conversationId,
  });
};
