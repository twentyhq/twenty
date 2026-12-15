import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
  RetryableLogicFunctionError,
  getConnection,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';

import { TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { TELEGRAM_CONNECTED_TEXT } from 'src/logic-functions/constants/telegram-connected-text';
import { TELEGRAM_CONNECTION_CONFLICT_REASON } from 'src/logic-functions/constants/telegram-connection-conflict-reason';
import { TELEGRAM_CONNECTION_FAILED_REASON } from 'src/logic-functions/constants/telegram-connection-failed-reason';
import { type TelegramConnectionHookPayload } from 'src/logic-functions/types/telegram-connection-hook-payload.type';
import { claimTelegramUser } from 'src/logic-functions/utils/claim-telegram-user';
import { ensureTelegramWebhook } from 'src/logic-functions/utils/ensure-telegram-webhook';
import { getTelegramBotCredentialsOrThrow } from 'src/logic-functions/utils/get-telegram-bot-credentials-or-throw';
import { persistTelegramUserLink } from 'src/logic-functions/utils/persist-telegram-user-link';
import { sendTelegramMessage } from 'src/logic-functions/utils/send-telegram-message';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message';

type TelegramOnConnectResult = {
  outcome: 'LINKED' | 'LINK_CONFLICT' | 'LINKED_TO_ANOTHER_MEMBER';
};

export const telegramOnConnectHandler = async (
  { connectedAccountId }: TelegramConnectionHookPayload,
  context: Pick<LogicFunctionExecutionContext, 'workspaceId'>,
): Promise<TelegramOnConnectResult> => {
  const botCredentials = getTelegramBotCredentialsOrThrow();

  // Without the webhook the bot never hears the member, and only this error type makes the job retry.
  await ensureTelegramWebhook(botCredentials).catch((error: unknown) => {
    throw new RetryableLogicFunctionError(
      `Could not register the Telegram webhook: ${toErrorMessage(error)}`,
    );
  });

  const connection = await getConnection(connectedAccountId);
  const telegramUserId = connection.externalAccountId;
  const { workspaceMemberId } = connection;

  if (
    !isNonEmptyString(telegramUserId) ||
    !isNonEmptyString(workspaceMemberId)
  ) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Telegram account or no workspace member`,
    );
  }

  const refuse = async (
    outcome: 'LINK_CONFLICT' | 'LINKED_TO_ANOTHER_MEMBER',
  ): Promise<TelegramOnConnectResult> => {
    await reportConnectionAuthFailure({
      connectionId: connectedAccountId,
      reason: TELEGRAM_CONNECTION_CONFLICT_REASON,
    });

    return { outcome };
  };

  const isClaimed = await claimTelegramUser({
    telegramUserId,
    workspaceId: context.workspaceId,
  });

  if (!isClaimed) {
    return refuse('LINK_CONFLICT');
  }

  const persistOutcome = await persistTelegramUserLink({
    client: new CoreApiClient({ runAs: 'application' }),
    user: {
      id: Number(telegramUserId),
      first_name: connection.name,
      username: connection.handle.startsWith('@')
        ? connection.handle.slice(1)
        : undefined,
    },
    workspaceMemberId,
  });

  if (persistOutcome === 'LINKED_TO_ANOTHER_MEMBER') {
    return refuse(persistOutcome);
  }

  // A member who turned off "allow messages" at login is linked all the same; the bot answers once they write to it.
  await sendTelegramMessage({
    botToken: botCredentials.botToken,
    chatId: Number(telegramUserId),
    text: TELEGRAM_CONNECTED_TEXT,
  }).catch((error: unknown) => {
    console.warn('[telegram] could not send the welcome message', error);
  });

  return { outcome: 'LINKED' };
};

export const telegramOnConnectJobFailureHandler = async ({
  payload,
  error,
}: LogicFunctionJobFailure<TelegramConnectionHookPayload>): Promise<void> => {
  console.error(
    `[telegram] could not link connection ${payload.connectedAccountId}: ${error.type}: ${error.message}`,
  );

  // The login itself succeeded, so without this the connection shows as healthy with no link behind it.
  await reportConnectionAuthFailure({
    connectionId: payload.connectedAccountId,
    reason: TELEGRAM_CONNECTION_FAILED_REASON,
  });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-on-connect',
  description:
    'Registers the bot webhook, links the Telegram account of a new connection to its workspace member and welcomes them in Telegram.',
  timeoutSeconds: 30,
  handler: telegramOnConnectHandler,
  onJobFailure: telegramOnConnectJobFailureHandler,
});
