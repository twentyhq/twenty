import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getLinkedinPublicIdentifierKey } from 'src/logic-functions/utils/get-linkedin-public-identifier-key.util';
import { lookUpLinkedinProfile } from 'src/logic-functions/utils/look-up-linkedin-profile.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';
import { UnipileRequestError } from 'src/unipile/utils/request-unipile.util';

const isPermanentUnipileError = (error: unknown): boolean =>
  error instanceof UnipileRequestError &&
  isDefined(error.status) &&
  error.status >= 400 &&
  error.status < 500 &&
  error.status !== 429;

export const withLinkedinPublicIdentifier = async ({
  unipileAccountId,
  user,
  dailyLookupLimit,
  shouldLookUp,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  user: UnipileUser;
  dailyLookupLimit: number;
  shouldLookUp?: () => Promise<boolean>;
  deadlineAtMs?: number;
}): Promise<UnipileUser> => {
  if (isNonEmptyString(user.public_identifier)) {
    return user;
  }

  const cacheKey = getLinkedinPublicIdentifierKey(user.id);
  const cachedPublicIdentifier = await kv.get<string>(cacheKey);

  if (isNonEmptyString(cachedPublicIdentifier)) {
    return { ...user, public_identifier: cachedPublicIdentifier };
  }

  if (isDefined(shouldLookUp) && !(await shouldLookUp())) {
    return user;
  }

  try {
    const { public_identifier: publicIdentifier } = await lookUpLinkedinProfile(
      {
        unipileAccountId,
        userId: user.id,
        dailyLookupLimit,
        deadlineAtMs,
      },
    );

    return isNonEmptyString(publicIdentifier)
      ? { ...user, public_identifier: publicIdentifier }
      : user;
  } catch (error) {
    if (!isPermanentUnipileError(error)) {
      throw error;
    }

    console.warn(
      `[linkedin] could not resolve the public identifier of ${user.id}: ${error instanceof Error ? error.message : String(error)}`,
    );

    return user;
  }
};
