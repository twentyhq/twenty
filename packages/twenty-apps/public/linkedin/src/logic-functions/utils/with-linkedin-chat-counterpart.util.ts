import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinChatCounterparts } from 'src/logic-functions/utils/get-linkedin-chat-counterparts.util';
import { getLinkedinDisplayNameKey } from 'src/logic-functions/utils/get-linkedin-display-name-key.util';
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
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const profile = await getUnipileUser({
    accountId: unipileAccountId,
    userId,
    deadlineAtMs,
  });
  const displayName =
    profile.display_name?.trim() ||
    [profile.first_name, profile.last_name]
      .map((namePart) => namePart?.trim())
      .filter(isNonEmptyString)
      .join(' ');

  return isNonEmptyString(displayName) ? displayName : undefined;
};

// Unipile lists a conversation opened by a new connection with neither a name nor its counterpart, only their user_id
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

  const cacheKey = getLinkedinDisplayNameKey(userId);

  try {
    const displayName =
      (await kv.get<string>(cacheKey)) ??
      (await lookUpDisplayName({ unipileAccountId, userId, deadlineAtMs }));

    if (!isNonEmptyString(displayName)) {
      return chat;
    }

    await kv.set(cacheKey, displayName);

    return { ...chat, user: { id: userId, display_name: displayName } };
  } catch (error) {
    console.warn(
      `[linkedin] could not resolve the counterpart of chat ${chat.id}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return chat;
  }
};
