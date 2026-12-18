import { isNonEmptyString } from '@sniptt/guards';

// Facebook usernames, or the numeric id of profiles that have none
const MESSENGER_USERNAME_PATTERN = /^[a-z0-9.]{1,50}$/;

const MESSENGER_PROFILE_URL_PATTERNS = [
  /^(?:https?:\/\/)?(?:www\.|m\.|web\.)?facebook\.com\/profile\.php\?(?:[^#]*&)?id=(\d+)(?:[&#].*)?$/i,
  /^(?:https?:\/\/)?(?:www\.|m\.|web\.)?facebook\.com\/([^/?#]+)\/?(?:[?#].*)?$/i,
  /^(?:https?:\/\/)?(?:www\.)?messenger\.com\/t\/([^/?#]+)\/?(?:[?#].*)?$/i,
  /^(?:https?:\/\/)?m\.me\/([^/?#]+)\/?(?:[?#].*)?$/i,
];

export const getMessengerUsername = (
  value: string | null | undefined,
): string | undefined => {
  if (!isNonEmptyString(value)) {
    return undefined;
  }

  const trimmedValue = value.trim();
  const profileUrlUsername = MESSENGER_PROFILE_URL_PATTERNS.map(
    (pattern) => pattern.exec(trimmedValue)?.[1],
  ).find(isNonEmptyString);
  const username = (
    profileUrlUsername ?? trimmedValue.replace(/^@/, '')
  ).toLowerCase();

  return MESSENGER_USERNAME_PATTERN.test(username) &&
    username !== 'profile.php'
    ? username
    : undefined;
};
