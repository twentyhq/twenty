import { TELEGRAM_THINKING_DRAFT_REFRESH_INTERVAL_MS } from 'src/logic-functions/constants/telegram-thinking-draft-refresh-interval-ms';
import { TELEGRAM_TYPING_REFRESH_INTERVAL_MS } from 'src/logic-functions/constants/telegram-typing-refresh-interval-ms';
import { callTelegramApiOrThrow } from 'src/logic-functions/utils/call-telegram-api-or-throw';

export const startTelegramThinkingStatus = ({
  botToken,
  chatId,
  draftId,
}: {
  botToken: string;
  chatId: number;
  draftId: number;
}): (() => void) => {
  const send = ({
    method,
    params,
  }: {
    method: string;
    params: Record<string, unknown>;
  }) => {
    callTelegramApiOrThrow({ botToken, method, params }).catch(
      (error: unknown) => {
        console.warn(`[telegram] ${method} failed`, error);
      },
    );
  };
  const sendTyping = () =>
    send({
      method: 'sendChatAction',
      params: { chat_id: chatId, action: 'typing' },
    });
  // A draft without text shows the "Thinking…" placeholder, on clients that hide a bot's typing status too.
  const sendThinkingDraft = () =>
    send({
      method: 'sendMessageDraft',
      params: { chat_id: chatId, draft_id: draftId },
    });

  sendTyping();
  sendThinkingDraft();

  const timers = [
    setInterval(sendTyping, TELEGRAM_TYPING_REFRESH_INTERVAL_MS),
    setInterval(sendThinkingDraft, TELEGRAM_THINKING_DRAFT_REFRESH_INTERVAL_MS),
  ];

  return () => timers.forEach((timer) => clearInterval(timer));
};
