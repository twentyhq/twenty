import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_PROFILE_BASE_URL } from 'src/constants/instagram-profile-base-url.constant';
import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

export const buildInstagramProfileHandle = (
  value: string | null | undefined,
): string | undefined => {
  const username = getInstagramUsername(value);

  return isDefined(username)
    ? `${INSTAGRAM_PROFILE_BASE_URL}${username}`
    : undefined;
};
