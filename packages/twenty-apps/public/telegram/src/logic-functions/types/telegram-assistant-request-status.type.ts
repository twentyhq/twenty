import { type TELEGRAM_ASSISTANT_REQUEST_STATUS } from 'src/constants/telegram-bot';

export type TelegramAssistantRequestStatus =
  (typeof TELEGRAM_ASSISTANT_REQUEST_STATUS)[keyof typeof TELEGRAM_ASSISTANT_REQUEST_STATUS];
