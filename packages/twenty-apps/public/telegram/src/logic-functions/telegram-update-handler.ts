import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_UPDATE_HANDLER_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  TELEGRAM_ASSISTANT_AGENT_BUDGET_SECONDS,
  TELEGRAM_ASSISTANT_DELIVERY_BUDGET_SECONDS,
  TELEGRAM_ASSISTANT_REQUEST_TIMEOUT_SECONDS,
} from 'src/constants/telegram-bot';
import {
  TELEGRAM_ASSISTANT_ATTACHMENT_REFUSED_TEXT,
  TELEGRAM_ASSISTANT_HELP_TEXT,
  TELEGRAM_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT,
  TELEGRAM_BOT_UNLINKED_TEXT,
  TELEGRAM_CONNECTED_TEXT,
  TELEGRAM_DISCONNECTED_TEXT,
  TELEGRAM_FEEDBACK_NOT_SAVED_TEXT,
  TELEGRAM_FEEDBACK_SAVED_TEXT,
  TELEGRAM_NOT_CONNECTED_TEXT,
} from 'src/constants/telegram-bot-texts';
import { findTelegramUserLinks } from 'src/logic-functions/data/find-telegram-user-links';
import { saveTelegramAssistantFeedback } from 'src/logic-functions/data/save-telegram-assistant-feedback';
import { type TelegramUpdateHandlerResult } from 'src/logic-functions/types/telegram-update-handler-result.type';
import { type TelegramUpdatesDispatchPayload } from 'src/logic-functions/types/telegram-updates-dispatch-payload.type';
import { answerTelegramAssistantRequest } from 'src/logic-functions/utils/answer-telegram-assistant-request';
import { callTelegramApiOrThrow } from 'src/logic-functions/utils/call-telegram-api-or-throw';
import { disconnectTelegramUser } from 'src/logic-functions/utils/disconnect-telegram-user';
import { findTelegramBotUserConnection } from 'src/logic-functions/utils/find-telegram-bot-user-connection.util';
import { persistTelegramUserLink } from 'src/logic-functions/utils/persist-telegram-user-link';
import { getTelegramBotCredentialsOrThrow } from 'src/logic-functions/utils/get-telegram-bot-credentials-or-throw';
import { isTelegramAttachmentReadable } from 'src/logic-functions/utils/is-telegram-attachment-readable';
import { parseTelegramUpdate } from 'src/logic-functions/utils/parse-telegram-update';
import { sendTelegramMessage } from 'src/logic-functions/utils/send-telegram-message';

const findTelegramBotUserConnectionOrWarn = (telegramUserId: string) =>
  findTelegramBotUserConnection(telegramUserId).catch((error: unknown) => {
    console.warn('[telegram] could not read the Telegram connections', error);

    return undefined;
  });

export const telegramUpdateHandler = async (
  payload: TelegramUpdatesDispatchPayload,
): Promise<TelegramUpdateHandlerResult> => {
  const startedAtMs = Date.now();
  const event = parseTelegramUpdate(payload.update);

  if (!isDefined(event)) {
    return { outcome: 'SKIPPED' };
  }

  const { botToken } = getTelegramBotCredentialsOrThrow();
  const client = new CoreApiClient({ runAs: 'application' });
  const telegramUserId = `${event.user.id}`;

  // The account stays routed to this workspace while a connection holds it, so /start can link it again
  if (event.kind === 'BLOCKED' || event.kind === 'DISCONNECT') {
    await disconnectTelegramUser({
      client,
      telegramUserId,
      keepsClaim: isDefined(
        await findTelegramBotUserConnectionOrWarn(telegramUserId),
      ),
    });

    if (event.kind === 'DISCONNECT') {
      await sendTelegramMessage({
        botToken,
        chatId: event.chatId,
        text: TELEGRAM_DISCONNECTED_TEXT,
      });
    }

    return { outcome: 'DISCONNECTED' };
  }

  if (event.kind === 'FEEDBACK') {
    const isSaved = await saveTelegramAssistantFeedback({
      client,
      id: event.requestId,
      telegramUserId,
      feedback: event.feedback,
    });

    await callTelegramApiOrThrow({
      botToken,
      method: 'answerCallbackQuery',
      params: {
        callback_query_id: event.callbackQueryId,
        text: isSaved
          ? TELEGRAM_FEEDBACK_SAVED_TEXT
          : TELEGRAM_FEEDBACK_NOT_SAVED_TEXT,
      },
    });

    return { outcome: isSaved ? 'FEEDBACK_SAVED' : 'FEEDBACK_NOT_SAVED' };
  }

  const reply = (text: string) =>
    sendTelegramMessage({ botToken, chatId: event.chatId, text });

  const links = await findTelegramUserLinks({
    client,
    filter: { telegramUserId },
  });

  const workspaceMemberId = links
    .map((link) => link.workspaceMemberId)
    .find(isDefined);

  if (!isDefined(workspaceMemberId)) {
    const connection =
      await findTelegramBotUserConnectionOrWarn(telegramUserId);

    if (!isDefined(connection?.workspaceMemberId)) {
      await disconnectTelegramUser({ client, telegramUserId });
      await reply(TELEGRAM_NOT_CONNECTED_TEXT);

      return { outcome: 'NOT_CONNECTED' };
    }

    if (event.kind !== 'MESSAGE' || event.text.trim() !== '/start') {
      await reply(TELEGRAM_BOT_UNLINKED_TEXT);

      return { outcome: 'NOT_CONNECTED' };
    }

    const linkOutcome = await persistTelegramUserLink({
      client,
      user: event.user,
      workspaceMemberId: connection.workspaceMemberId,
    });

    await reply(
      linkOutcome === 'LINKED'
        ? TELEGRAM_CONNECTED_TEXT
        : TELEGRAM_NOT_CONNECTED_TEXT,
    );

    return { outcome: linkOutcome === 'LINKED' ? 'RELINKED' : 'NOT_CONNECTED' };
  }

  const { attachment } = event;

  if (isDefined(attachment) && !isTelegramAttachmentReadable(attachment)) {
    await reply(TELEGRAM_ASSISTANT_ATTACHMENT_REFUSED_TEXT);

    return { outcome: 'ATTACHMENT_REFUSED' };
  }

  if (!isNonEmptyString(event.text) && !isDefined(attachment)) {
    await reply(TELEGRAM_ASSISTANT_UNSUPPORTED_MESSAGE_TEXT);

    return { outcome: 'UNSUPPORTED_MESSAGE' };
  }

  if (event.text.startsWith('/')) {
    await reply(TELEGRAM_ASSISTANT_HELP_TEXT);

    return { outcome: 'CONNECTED' };
  }

  const outcome = await answerTelegramAssistantRequest({
    client,
    botToken,
    chatId: event.chatId,
    messageId: event.messageId,
    telegramUserId,
    workspaceMemberId,
    requestText: isNonEmptyString(event.text)
      ? event.text
      : (attachment?.fileName ?? ''),
    attachment,
    agentDeadlineAtMs:
      startedAtMs + TELEGRAM_ASSISTANT_AGENT_BUDGET_SECONDS * 1000,
    deliveryDeadlineAtMs:
      startedAtMs + TELEGRAM_ASSISTANT_DELIVERY_BUDGET_SECONDS * 1000,
  });

  return { outcome };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_UPDATE_HANDLER_UNIVERSAL_IDENTIFIER,
  name: 'telegram-update-handler',
  description:
    'Receives a verified Telegram update from the updates route, in the workspace that claimed its sender. Removes the link on /disconnect or when the user blocks the bot, saves a thumbs up or down tapped under an answer on its request, reads one attached photo or PDF, and otherwise records the message as a Telegram Assistant Request, once per chat and message id, runs the Telegram Assistant agent as the linked member and sends the answer back to the chat.',
  timeoutSeconds: TELEGRAM_ASSISTANT_REQUEST_TIMEOUT_SECONDS,
  handler: telegramUpdateHandler,
});
