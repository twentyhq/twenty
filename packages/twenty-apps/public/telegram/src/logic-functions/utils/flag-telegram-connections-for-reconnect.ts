import {
  listConnections,
  reportConnectionAuthFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';
import { TELEGRAM_CONNECTION_DISCONNECTED_REASON } from 'src/logic-functions/constants/telegram-connection-disconnected-reason';
import { type TelegramReconnectFlagPayload } from 'src/logic-functions/types/telegram-reconnect-flag-payload.type';
import { getConnectionTelegramUserId } from 'src/logic-functions/utils/get-connection-telegram-user-id.util';

export const flagTelegramConnectionsForReconnect = async ({
  telegramUserId,
  workspaceMemberId,
}: TelegramReconnectFlagPayload): Promise<void> => {
  try {
    const connections = await listConnections({
      providerName: TELEGRAM_PROVIDER_NAME,
    });

    for (const connection of connections) {
      if (
        (!isDefined(workspaceMemberId) ||
          connection.workspaceMemberId === workspaceMemberId) &&
        !isDefined(connection.authFailedAt) &&
        (await getConnectionTelegramUserId({
          connectedAccountId: connection.id,
          externalAccountId: connection.externalAccountId,
        })) === telegramUserId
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
