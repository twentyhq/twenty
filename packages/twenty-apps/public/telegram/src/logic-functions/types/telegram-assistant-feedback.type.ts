import { type TELEGRAM_ASSISTANT_FEEDBACK } from 'src/constants/telegram-bot';

export type TelegramAssistantFeedback =
  (typeof TELEGRAM_ASSISTANT_FEEDBACK)[keyof typeof TELEGRAM_ASSISTANT_FEEDBACK];
