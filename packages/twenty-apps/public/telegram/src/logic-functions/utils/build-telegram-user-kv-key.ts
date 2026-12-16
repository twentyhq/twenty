import { TELEGRAM_USER_KV_KEY_PREFIX } from 'src/constants/telegram-bot';

export const buildTelegramUserKvKey = (telegramUserId: string): string =>
  `${TELEGRAM_USER_KV_KEY_PREFIX}:${telegramUserId}`;
