import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinActionRecipientIdentifierOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier-or-throw.util';
import { getLinkedinProviderIdKey } from 'src/logic-functions/utils/get-linkedin-provider-id-key.util';
import { getUnipileUserProfile } from 'src/unipile/utils/get-unipile-user-profile.util';

// For actions that need fresh profile data: always looks the profile up, unlike getLinkedinActionRecipientOrThrow
export const getLinkedinActionProfileOrThrow = async ({
  recipientProfileUrl,
  unipileAccountId,
  deadlineAtMs,
  sections,
}: {
  recipientProfileUrl: unknown;
  unipileAccountId: string;
  deadlineAtMs: number;
  sections?: Parameters<typeof getUnipileUserProfile>[0]['sections'];
}) => {
  const profileIdentifier =
    getLinkedinActionRecipientIdentifierOrThrow(recipientProfileUrl);

  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
  });

  const profile = await getUnipileUserProfile({
    accountId: unipileAccountId,
    userId: profileIdentifier,
    sections,
    deadlineAtMs,
  });

  await kv.set(getLinkedinProviderIdKey(profileIdentifier), profile.id);

  return profile;
};
