import { isNonEmptyString } from '@sniptt/guards';

// Connections made with "Log in with Telegram" before Unipile hold the Telegram user id, which is all digits
export const isLegacyTelegramLoginConnection = (
  externalAccountId: string | null | undefined,
): boolean =>
  isNonEmptyString(externalAccountId) && /^\d+$/.test(externalAccountId);
