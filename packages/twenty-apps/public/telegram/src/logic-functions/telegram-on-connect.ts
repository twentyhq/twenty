import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
  createMessageChannel,
  getConnection,
  kv,
  listMessageChannels,
  updateMessageChannel,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS } from 'src/constants/telegram-history-import';
import {
  TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_PERSON_TELEGRAM_HANDLE_FIELD_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import {
  TELEGRAM_CONNECTED_TEXT,
  TELEGRAM_CONNECTION_FAILED_REASON,
} from 'src/constants/telegram-bot-texts';
import { type TelegramConnectionHookPayload } from 'src/logic-functions/types/telegram-connection-hook-payload.type';
import { getTelegramUnipileAccountLinkedAt } from 'src/logic-functions/utils/telegram-unipile-account-linked-at-kv.util';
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
  botOutcome:
    | 'LINKED'
    | 'LINK_CONFLICT'
    | 'LINKED_TO_ANOTHER_MEMBER'
    | 'NO_USER_ID'
    | 'LINK_FAILED';
  messageChannelId: string;
};

// The bot is optional: a bot failure is logged and never blocks the conversation sync
const linkTelegramBot = async ({
  connectedAccountId,
  unipileAccountId,
  workspaceId,
  workspaceMemberId,
  name,
  handle,
}: Parameters<typeof linkTelegramBotUser>[0]): Promise<
  TelegramOnConnectResult['botOutcome']
> => {
  const botCredentials = getTelegramBotCredentials();

  try {
    if (botCredentials.success) {
      await ensureTelegramWebhook(botCredentials.credentials);
    }

    const botLink = await linkTelegramBotUser({
      connectedAccountId,
      unipileAccountId,
      workspaceId,
      workspaceMemberId,
      name,
      handle,
    });

    if (botLink.outcome !== 'LINKED') {
      console.warn(
        `[telegram] connection ${connectedAccountId}: bot not linked (${botLink.outcome})`,
      );

      return botLink.outcome;
    }

    // A member who never started the bot is linked all the same; the bot answers once they write to it
    if (botCredentials.success) {
      await sendTelegramMessage({
        botToken: botCredentials.credentials.botToken,
        chatId: Number(botLink.telegramUserId),
        text: TELEGRAM_CONNECTED_TEXT,
      }).catch((error: unknown) => {
        console.warn('[telegram] could not send the welcome message', error);
      });
    }

    return 'LINKED';
  } catch (error) {
    console.warn(
      `[telegram] connection ${connectedAccountId}: bot not linked: ${toErrorMessage(error)}`,
    );

    return 'LINK_FAILED';
  }
};

export const telegramOnConnectHandler = async (
  { connectedAccountId }: TelegramConnectionHookPayload,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<TelegramOnConnectResult | { messageChannelId: null }> => {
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

  // A disconnect clears this record, so a retry queued before it does not resume the archived connection
  const linkedAt = await getTelegramUnipileAccountLinkedAt(unipileAccountId);

  if (!isNonEmptyString(linkedAt)) {
    return { messageChannelId: null };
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

  // Disconnecting keeps the channel with sync disabled, so connecting the account again turns it back on
  if (isDefined(existingChannel) && !existingChannel.isSyncEnabled) {
    await updateMessageChannel({ id: existingChannel.id, isSyncEnabled: true });
  }

  await kv.set(getUnipileAccountClaimKey(unipileAccountId), undefined, {
    scope: 'SERVER',
  });

  await restartTelegramHistoryImport({
    connectedAccountId,
    settings: await getTelegramSettings(connectedAccountId),
    delayMs: TELEGRAM_CONNECT_HISTORY_IMPORT_DELAY_MILLISECONDS,
  });

  const botOutcome = await linkTelegramBot({
    connectedAccountId,
    unipileAccountId,
    workspaceId: context.workspaceId,
    workspaceMemberId,
    name: connection.name,
    handle: connection.handle,
  });

  return { botOutcome, messageChannelId: channel.id };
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
    'Creates the message channel of a new Telegram connection and imports its most recent conversations, then links the account to its workspace member for the bot, registers the bot webhook and welcomes them. A bot failure never blocks the sync.',
  timeoutSeconds: 30,
  handler: telegramOnConnectHandler,
  onJobFailure: telegramOnConnectJobFailureHandler,
});
