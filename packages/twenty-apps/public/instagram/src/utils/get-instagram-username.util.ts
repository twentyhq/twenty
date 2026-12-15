import { isNonEmptyString } from '@sniptt/guards';

const INSTAGRAM_USERNAME_PATTERN = /^[a-z0-9._]{1,30}$/;

const INSTAGRAM_PROFILE_URL_PATTERN =
  /^(?:https?:\/\/)?(?:www\.|m\.)?instagram\.com\/([^/?#]+)\/?(?:[?#].*)?$/i;

// Accepts a username, an @username or a profile URL, and returns the lowercase username
export const getInstagramUsername = (
  value: string | null | undefined,
): string | undefined => {
  if (!isNonEmptyString(value)) {
    return undefined;
  }

  const trimmedValue = value.trim();
  const username = (
    INSTAGRAM_PROFILE_URL_PATTERN.exec(trimmedValue)?.[1] ??
    trimmedValue.replace(/^@/, '')
  ).toLowerCase();

  return INSTAGRAM_USERNAME_PATTERN.test(username) ? username : undefined;
};
