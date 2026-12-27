import { isNonEmptyString } from '@sniptt/guards';
import {
  deleteMessageChannel,
  kv,
  listMessageChannels,
} from 'twenty-sdk/logic-function';

import { isDefined } from 'twenty-sdk/utils';

import { getTelegramHistoryImportState } from 'src/logic-functions/utils/get-telegram-history-import-state.util';
import { deleteTelegramHistoryImportData } from 'src/logic-functions/utils/telegram-history-import-kv.util';
import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { removeTelegramUnipileAccount } from 'src/logic-functions/utils/remove-telegram-unipile-account.util';

export const removeTelegramConnectionResources = async ({
  connectedAccountId,
  unipileAccountId,
  shouldDeleteMessageChannels,
}: {
  connectedAccountId: string;
  unipileAccountId: string | null;
  shouldDeleteMessageChannels: boolean;
}): Promise<void> => {
  if (shouldDeleteMessageChannels) {
    const channels = await listMessageChannels({ connectedAccountId });

    await Promise.all(
      channels.map((channel) => deleteMessageChannel(channel.id)),
    );
  }

  const historyImport = await getTelegramHistoryImportState(connectedAccountId);

  if (isDefined(historyImport)) {
    await deleteTelegramHistoryImportData({
      connectedAccountId,
      runId: historyImport.runId,
    });
  }

  // Settings stay with a kept channel, so a reconnect imports the same chats
  await Promise.all(
    (['settings', 'history-import', 'bot-user'] as const)
      .filter((kind) => shouldDeleteMessageChannels || kind !== 'settings')
      .map((kind) =>
        kv.delete(getTelegramConnectionKvKey({ kind, connectedAccountId })),
      ),
  );

  if (isNonEmptyString(unipileAccountId)) {
    await removeTelegramUnipileAccount(unipileAccountId);
  }
};
