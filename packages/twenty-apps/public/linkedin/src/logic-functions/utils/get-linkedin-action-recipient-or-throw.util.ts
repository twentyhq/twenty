import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { getLinkedinProviderIdKey } from 'src/logic-functions/utils/get-linkedin-provider-id-key.util';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const getLinkedinActionRecipientOrThrow = async ({
  recipientProfileUrl,
  unipileAccountId,
  deadlineAtMs,
}: {
  recipientProfileUrl: unknown;
  unipileAccountId: string;
  deadlineAtMs: number;
}): Promise<{ providerId: string }> => {
  const profileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(profileIdentifier)) {
    throw new Error(
      `"${String(recipientProfileUrl ?? '')}" is not a LinkedIn profile URL.`,
    );
  }

  const cacheKey = getLinkedinProviderIdKey(profileIdentifier);
  const cachedProviderId = await kv.get<string>(cacheKey);

  if (isNonEmptyString(cachedProviderId)) {
    return { providerId: cachedProviderId };
  }

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const { id: providerId } = await getUnipileUser({
    accountId: unipileAccountId,
    userId: profileIdentifier,
    deadlineAtMs,
  });

  await kv.set(cacheKey, providerId);

  return { providerId };
};
