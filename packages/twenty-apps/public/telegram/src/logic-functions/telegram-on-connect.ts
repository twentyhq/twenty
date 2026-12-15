import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
  RetryableLogicFunctionError,
  createMessageChannel,
  getConnection,
  kv,
  listMessageChannels,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS } from 'src/constants/telegram-connect-history-import-delay-milliseconds.constant';
import {
  TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { TELEGRAM_CONNECTED_TEXT } from 'src/logic-functions/constants/telegram-connected-text';
import { TELEGRAM_CONNECTION_CONFLICT_REASON } from 'src/logic-functions/constants/telegram-connection-conflict-reason';
import { TELEGRAM_CONNECTION_FAILED_REASON } from 'src/logic-functions/constants/telegram-connection-failed-reason';
import { type TelegramConnectionHookPayload } from 'src/logic-functions/types/telegram-connection-hook-payload.type';
import { ensureTelegramWebhook } from 'src/logic-functions/utils/ensure-telegram-webhook';
import { getTelegramBotCredentials } from 'src/logic-functions/utils/get-telegram-bot-credentials';
import { getTelegramChannelIdentityOrThrow } from 'src/logic-functions/utils/get-telegram-channel-identity-or-throw.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { linkTelegramBotUser } from 'src/logic-functions/utils/link-telegram-bot-user.util';
import { restartTelegramHistoryImport } from 'src/logic-functions/utils/restart-telegram-history-import.util';
import { sendTelegramMessage } from 'src/logic-functions/utils/send-telegram-message';
import { storeTelegramDefaultImportPolicy } from 'src/logic-functions/utils/store-telegram-default-import-policy.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';
import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

type TelegramOnConnectResult = {
  outcome:
    'LINKED' | 'LINK_CONFLICT' | 'LINKED_TO_ANOTHER_MEMBER' | 'NO_USER_ID';
  messageChannelId?: string;
};

export const telegramOnConnectHandler = async (
  { connectedAccountId }: TelegramConnectionHookPayload,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<TelegramOnConnectResult> => {
  const botCredentials = getTelegramBotCredentials();

  // Without the webhook the bot never hears the member, and only this error type makes the job retry
  if (botCredentials.success) {
    await ensureTelegramWebhook(botCredentials.credentials).catch(
      (error: unknown) => {
        throw new RetryableLogicFunctionError(
          `Could not register the Telegram webhook: ${toErrorMessage(error)}`,
        );
      },
    );
  }

  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;
  const { workspaceMemberId } = connection;

  if (
    !isNonEmptyString(unipileAccountId) ||
    !isNonEmptyString(workspaceMemberId)
  ) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Unipile account or no workspace member`,
    );
  }

  const botLink = await linkTelegramBotUser({
    connectedAccountId,
    unipileAccountId,
    workspaceId: context.workspaceId,
    workspaceMemberId,
    name: connection.name,
    handle: connection.handle,
  });

  if (
    botLink.outcome === 'LINK_CONFLICT' ||
    botLink.outcome === 'LINKED_TO_ANOTHER_MEMBER'
  ) {
    await reportConnectionAuthFailure({
      connectionId: connectedAccountId,
      reason: TELEGRAM_CONNECTION_CONFLICT_REASON,
    });

    return { outcome: botLink.outcome };
  }

  const [existingChannel] = await listMessageChannels({ connectedAccountId });

  const channel =
    existingChannel ??
    (await createMessageChannel({
      connectedAccountId,
      ...(await getTelegramChannelIdentityOrThrow(unipileAccountId)),
      visibility: 'METADATA',
      participantHandleFieldUniversalIdentifier:
        TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
      messagingProvider: {
        universalIdentifier: TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
      },
    }));

  if (!isDefined(existingChannel)) {
    await storeTelegramDefaultImportPolicy(connectedAccountId);
  }

  await kv.set(getUnipileAccountClaimKey(unipileAccountId), undefined, {
    scope: 'SERVER',
  });

  await restartTelegramHistoryImport({
    connectedAccountId,
    settings: await getTelegramSettings(connectedAccountId),
    delayMs: TELEGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS,
  });

  // A member who never started the bot is linked all the same; the bot answers once they write to it
  if (botCredentials.success && botLink.outcome === 'LINKED') {
    await sendTelegramMessage({
      botToken: botCredentials.credentials.botToken,
      chatId: Number(botLink.telegramUserId),
      text: TELEGRAM_CONNECTED_TEXT,
    }).catch((error: unknown) => {
      console.warn('[telegram] could not send the welcome message', error);
    });
  }

  return { outcome: botLink.outcome, messageChannelId: channel.id };
};

export const telegramOnConnectJobFailureHandler = async ({
  payload,
  error,
}: LogicFunctionJobFailure<TelegramConnectionHookPayload>): Promise<void> => {
  console.error(
    `[telegram] could not set up connection ${payload.connectedAccountId}: ${error.type}: ${error.message}`,
  );

  await reportConnectionAuthFailure({
    connectionId: payload.connectedAccountId,
    reason: TELEGRAM_CONNECTION_FAILED_REASON,
  });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-on-connect',
  description:
    'Links the Telegram account of a new connection to its workspace member for the bot, registers the bot webhook and welcomes them, creates the message channel and imports the most recent conversations.',
  timeoutSeconds: 30,
  handler: telegramOnConnectHandler,
  onJobFailure: telegramOnConnectJobFailureHandler,
});
