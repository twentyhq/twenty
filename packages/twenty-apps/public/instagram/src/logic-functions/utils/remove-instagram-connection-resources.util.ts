import { isNonEmptyString } from '@sniptt/guards';
import {
  deleteMessageChannel,
  kv,
  listMessageChannels,
} from 'twenty-sdk/logic-function';

import { isDefined } from 'twenty-sdk/utils';

import { getInstagramHistoryImportState } from 'src/logic-functions/utils/get-instagram-history-import-state.util';
import { deleteInstagramHistoryImportData } from 'src/logic-functions/utils/instagram-history-import-kv.util';
import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';
import { removeInstagramUnipileAccount } from 'src/logic-functions/utils/remove-instagram-unipile-account.util';

export const removeInstagramConnectionResources = async ({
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
    await getInstagramHistoryImportState(connectedAccountId);

  if (isDefined(historyImport)) {
    await deleteInstagramHistoryImportData({
      connectedAccountId,
      runId: historyImport.runId,
    });
  }

  // Settings stay with a kept channel, so a reconnect imports the same chats
  await Promise.all(
    (['settings', 'history-import'] as const)
      .filter((kind) => shouldDeleteMessageChannels || kind !== 'settings')
      .map((kind) =>
        kv.delete(getInstagramConnectionKvKey({ kind, connectedAccountId })),
      ),
  );

  if (isNonEmptyString(unipileAccountId)) {
    await removeInstagramUnipileAccount(unipileAccountId);
  }
};
