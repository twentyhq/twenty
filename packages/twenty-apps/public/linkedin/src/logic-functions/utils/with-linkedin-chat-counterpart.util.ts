import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_HISTORY_IMPORT_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-history-import-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinChatCounterparts } from 'src/logic-functions/utils/get-linkedin-chat-counterparts.util';
import { getLinkedinDisplayNameKey } from 'src/logic-functions/utils/get-linkedin-display-name-key.util';
import { getLinkedinPublicIdentifierKey } from 'src/logic-functions/utils/get-linkedin-public-identifier-key.util';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

const lookUpDisplayName = async ({
  unipileAccountId,
  userId,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  userId: string;
  deadlineAtMs?: number;
}): Promise<string | undefined> => {
  if (isDefined(deadlineAtMs) && Date.now() >= deadlineAtMs) {
    return undefined;
  }

  // History import limit: keeps the headroom live messages and workflow actions rely on
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_HISTORY_IMPORT_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const profile = await getUnipileUser({
    accountId: unipileAccountId,
    userId,
    deadlineAtMs,
  });

  if (isNonEmptyString(profile.public_identifier)) {
    await kv.set(
      getLinkedinPublicIdentifierKey(userId),
      profile.public_identifier,
    );
  }

  const displayName =
    profile.display_name?.trim() ||
    [profile.first_name, profile.last_name]
      .map((namePart) => namePart?.trim())
      .filter(isNonEmptyString)
      .join(' ');

  if (!isNonEmptyString(displayName)) {
    return undefined;
  }

  await kv.set(getLinkedinDisplayNameKey(userId), displayName);

  return displayName;
};

// Unipile lists a conversation started before the counterpart became a connection with neither a name nor its counterpart, only their user_id
export const withLinkedinChatCounterpart = async ({
  chat,
  unipileAccountId,
  deadlineAtMs,
}: {
  chat: UnipileChat;
  unipileAccountId: string;
  deadlineAtMs?: number;
}): Promise<UnipileChat> => {
  const userId = chat.user_id;

  if (
    chat.is_group ||
    !isNonEmptyString(userId) ||
    getLinkedinChatCounterparts(chat).length > 0
  ) {
    return chat;
  }

  try {
    const displayName =
      (await kv.get<string>(getLinkedinDisplayNameKey(userId))) ??
      (await lookUpDisplayName({ unipileAccountId, userId, deadlineAtMs }));

    return isNonEmptyString(displayName)
      ? { ...chat, user: { id: userId, display_name: displayName } }
      : chat;
  } catch (error) {
    console.warn(
      `[linkedin] could not resolve the counterpart of chat ${chat.id}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return chat;
  }
};
