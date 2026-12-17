import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { getLinkedinPublicIdentifierKey } from 'src/logic-functions/utils/get-linkedin-public-identifier-key.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { getUnipileUser } from 'src/unipile/utils/get-unipile-user.util';

export const lookUpLinkedinProfile = async ({
  unipileAccountId,
  userId,
  dailyLookupLimit,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  userId: string;
  dailyLookupLimit: number;
  deadlineAtMs?: number;
}): Promise<UnipileUser> => {
  await consumeLinkedinProfileLookupOrThrow({
    unipileAccountId,
    dailyLimit: dailyLookupLimit,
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

  return profile;
};
