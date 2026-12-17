import { isNonEmptyString } from '@sniptt/guards';
import {
  deleteMessageChannel,
  kv,
  listMessageChannels,
} from 'twenty-sdk/logic-function';

import { isDefined } from 'twenty-sdk/utils';

import { getMessengerHistoryImportState } from 'src/logic-functions/utils/get-messenger-history-import-state.util';
import { deleteMessengerHistoryImportData } from 'src/logic-functions/utils/messenger-history-import-kv.util';
import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { removeMessengerUnipileAccount } from 'src/logic-functions/utils/remove-messenger-unipile-account.util';

export const removeMessengerConnectionResources = async ({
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

  const historyImport =
    await getMessengerHistoryImportState(connectedAccountId);

  if (isDefined(historyImport)) {
    await deleteMessengerHistoryImportData({
      connectedAccountId,
      runId: historyImport.runId,
    });
  }

  // Settings stay with a kept channel, so a reconnect imports the same chats
  await Promise.all(
    (['settings', 'history-import'] as const)
      .filter((kind) => shouldDeleteMessageChannels || kind !== 'settings')
      .map((kind) =>
        kv.delete(getMessengerConnectionKvKey({ kind, connectedAccountId })),
      ),
  );

  if (isNonEmptyString(unipileAccountId)) {
    await removeMessengerUnipileAccount(unipileAccountId);
  }
};
