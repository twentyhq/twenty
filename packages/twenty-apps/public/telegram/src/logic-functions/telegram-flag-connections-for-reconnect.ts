import { defineLogicFunction } from 'twenty-sdk/define';

import { TELEGRAM_FLAG_CONNECTIONS_FOR_RECONNECT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramReconnectFlagPayload } from 'src/logic-functions/types/telegram-reconnect-flag-payload.type';
import { flagTelegramConnectionsForReconnect } from 'src/logic-functions/utils/flag-telegram-connections-for-reconnect';

export const telegramFlagConnectionsForReconnectHandler = async (
  payload: TelegramReconnectFlagPayload,
): Promise<void> => {
  await flagTelegramConnectionsForReconnect(payload);
};

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_FLAG_CONNECTIONS_FOR_RECONNECT_UNIVERSAL_IDENTIFIER,
  name: 'telegram-flag-connections-for-reconnect',
  description:
    'Marks the Telegram connection of a member whose account was disconnected from Twenty as needing a reconnect. Runs as a background job, where the connections of every member are visible, so it also works when an admin disconnects another member.',
  timeoutSeconds: 30,
  handler: telegramFlagConnectionsForReconnectHandler,
});
