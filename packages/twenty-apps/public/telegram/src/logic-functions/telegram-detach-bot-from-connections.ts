import { defineLogicFunction } from 'twenty-sdk/define';

import { TELEGRAM_DETACH_BOT_FROM_CONNECTIONS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramBotDetachmentPayload } from 'src/logic-functions/types/telegram-bot-detachment-payload.type';
import { detachTelegramBotFromConnections } from 'src/logic-functions/utils/detach-telegram-bot-from-connections';

export const telegramDetachBotFromConnectionsHandler = async (
  payload: TelegramBotDetachmentPayload,
): Promise<void> => {
  await detachTelegramBotFromConnections(payload);
};

export default defineLogicFunction({
  universalIdentifier:
    TELEGRAM_DETACH_BOT_FROM_CONNECTIONS_UNIVERSAL_IDENTIFIER,
  name: 'telegram-detach-bot-from-connections',
  description:
    'Forgets the bot link of the Telegram connections of a member whose account left the bot, without touching their conversation sync. Runs as a background job, where the connections of every member are visible, so it also works when an admin disconnects another member.',
  timeoutSeconds: 30,
  handler: telegramDetachBotFromConnectionsHandler,
});
