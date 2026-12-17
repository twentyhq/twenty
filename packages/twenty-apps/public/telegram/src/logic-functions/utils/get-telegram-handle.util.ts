import { isNonEmptyString } from '@sniptt/guards';

import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

const TELEGRAM_USERNAME_PATTERN = /^[a-z][a-z0-9_]{3,31}$/;

const TELEGRAM_USER_ID_PATTERN = /^\d{1,20}$/;

const TELEGRAM_LINK_PREFIX_PATTERN =
  /^(https?:\/\/)?(www\.)?(t|telegram)\.me\//;

export const toTelegramHandle = (
  value: string | undefined | null,
): string | undefined => {
  if (!isNonEmptyString(value)) {
    return undefined;
  }

  const candidate = value
    .trim()
    .toLowerCase()
    .replace(TELEGRAM_LINK_PREFIX_PATTERN, '')
    .replace(/^@/, '')
    .replace(/\/+$/, '');

  return TELEGRAM_USERNAME_PATTERN.test(candidate) ||
    TELEGRAM_USER_ID_PATTERN.test(candidate)
    ? candidate
    : undefined;
};

export const isTelegramUserIdHandle = (handle: string): boolean =>
  TELEGRAM_USER_ID_PATTERN.test(handle);

// Usernames are optional on Telegram, so people without one are known by their numeric id
export const getTelegramHandle = (
  user: Pick<UnipileUser, 'id' | 'public_identifier'>,
): string | undefined =>
  toTelegramHandle(user.public_identifier) ?? toTelegramHandle(user.id);
