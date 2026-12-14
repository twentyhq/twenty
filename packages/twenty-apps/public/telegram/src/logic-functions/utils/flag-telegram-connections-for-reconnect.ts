import {
  listConnections,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_USER_CONNECTION_PROVIDER_NAME } from 'src/constants/telegram-user-connection-provider-name';
import { TELEGRAM_CONNECTION_DISCONNECTED_REASON } from 'src/logic-functions/constants/telegram-connection-disconnected-reason';
import { type TelegramReconnectFlagPayload } from 'src/logic-functions/types/telegram-reconnect-flag-payload.type';

export const flagTelegramConnectionsForReconnect = async ({
  telegramUserId,
  workspaceMemberId,
}: TelegramReconnectFlagPayload): Promise<void> => {
  try {
    const connections = await listConnections({
      providerName: TELEGRAM_USER_CONNECTION_PROVIDER_NAME,
    });

    for (const connection of connections) {
      if (
        connection.externalAccountId === telegramUserId &&
        (!isDefined(workspaceMemberId) ||
          connection.workspaceMemberId === workspaceMemberId) &&
        !isDefined(connection.authFailedAt)
      ) {
        await reportConnectionAuthFailure({
          connectionId: connection.id,
          reason: TELEGRAM_CONNECTION_DISCONNECTED_REASON,
        });
      }
    }
  } catch (error) {
    console.warn('[telegram] could not flag the connection', error);
  }
};
