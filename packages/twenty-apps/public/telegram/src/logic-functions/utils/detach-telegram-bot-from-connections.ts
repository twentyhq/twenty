import { kv, listConnections } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-sync';
import { type TelegramBotDetachmentPayload } from 'src/logic-functions/types/telegram-bot-detachment-payload.type';
import { getConnectionTelegramUserId } from 'src/logic-functions/utils/get-connection-telegram-user-id.util';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';

// Leaving the bot only drops the bot link: the connection keeps syncing conversations
export const detachTelegramBotFromConnections = async ({
  telegramUserId,
  workspaceMemberId,
}: TelegramBotDetachmentPayload): Promise<void> => {
  try {
    const connections = await listConnections({
      providerName: TELEGRAM_PROVIDER_NAME,
    });

    for (const connection of connections) {
      if (
        (!isDefined(workspaceMemberId) ||
          connection.workspaceMemberId === workspaceMemberId) &&
        (await getConnectionTelegramUserId({
          connectedAccountId: connection.id,
          externalAccountId: connection.externalAccountId,
        })) === telegramUserId
      ) {
        await kv.delete(
          getTelegramConnectionKvKey({
            kind: 'bot-user',
            connectedAccountId: connection.id,
          }),
        );
      }
    }
  } catch (error) {
    console.warn(
      '[telegram] could not detach the bot from the connection',
      error,
    );
  }
};
