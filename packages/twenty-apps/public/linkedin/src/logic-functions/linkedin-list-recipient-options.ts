import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-attachment-deadline-margin-milliseconds.constant';
import { LINKEDIN_RECIPIENT_OPTIONS_MAX_COUNT } from 'src/constants/linkedin-recipient-options-max-count.constant';
import { LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { findOwnLinkedinConnections } from 'src/logic-functions/utils/find-own-linkedin-connections.util';
import { getCachedLinkedinOptions } from 'src/logic-functions/utils/get-cached-linkedin-options.util';
import { getLinkedinChatCounterparts } from 'src/logic-functions/utils/get-linkedin-chat-counterparts.util';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { isLinkedinGroupChat } from 'src/logic-functions/utils/is-linkedin-group-chat.util';
import { listMostRecentUnipileChats } from 'src/unipile/utils/list-most-recent-unipile-chats.util';
import { listUnipileInboxIds } from 'src/unipile/utils/list-unipile-inbox-ids.util';

const LINKEDIN_LIST_RECIPIENT_OPTIONS_TIMEOUT_SECONDS = 30;

type LinkedinRecipientOption = {
  value: string;
  label: string;
  logoUrl?: string;
};

export const linkedinListRecipientOptionsHandler = async (
  { connectedAccountId }: { connectedAccountId?: unknown },
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinRecipientOption[]> => {
  const { connections } = await findOwnLinkedinConnections({ context });
  const connection = connections.find(({ id }) => id === connectedAccountId);
  const unipileAccountId = connection?.externalAccountId;

  if (!isDefined(connection) || !isNonEmptyString(unipileAccountId)) {
    return [];
  }

  return getCachedLinkedinOptions({
    cacheKey: getLinkedinConnectionKvKey({
      kind: 'recipient-options',
      connectedAccountId: connection.id,
    }),
    fetchOptions: () => listRecipientOptions(unipileAccountId),
  });
};

const listRecipientOptions = async (
  unipileAccountId: string,
): Promise<LinkedinRecipientOption[]> => {
  const chats = await listMostRecentUnipileChats({
    accountId: unipileAccountId,
    inboxIds: await listUnipileInboxIds(unipileAccountId),
    limit: LINKEDIN_RECIPIENT_OPTIONS_MAX_COUNT,
    deadlineAtMs:
      Date.now() +
      LINKEDIN_LIST_RECIPIENT_OPTIONS_TIMEOUT_SECONDS * 1000 -
      LINKEDIN_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
  });

  const optionByValue = new Map<string, LinkedinRecipientOption>();

  for (const chat of chats) {
    const [counterpart] = getLinkedinChatCounterparts(chat);

    if (isLinkedinGroupChat(chat) || !isDefined(counterpart)) {
      continue;
    }

    const value = buildLinkedinProfileHandle(counterpart);

    if (optionByValue.has(value)) {
      continue;
    }

    const name = counterpart.display_name?.trim();

    optionByValue.set(value, {
      value,
      label: isNonEmptyString(name) ? name : value,
      ...(isNonEmptyString(counterpart.public_picture_url)
        ? { logoUrl: counterpart.public_picture_url }
        : {}),
    });
  }

  return [...optionByValue.values()];
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_LIST_RECIPIENT_OPTIONS_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-list-recipient-options',
  description:
    'Lists the people the requesting member has a recent LinkedIn conversation with on one of their accounts, for workflow input options.',
  timeoutSeconds: LINKEDIN_LIST_RECIPIENT_OPTIONS_TIMEOUT_SECONDS,
  handler: linkedinListRecipientOptionsHandler,
});
