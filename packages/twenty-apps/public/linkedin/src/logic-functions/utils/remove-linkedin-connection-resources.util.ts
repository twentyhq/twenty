import { isNonEmptyString } from '@sniptt/guards';
import {
  deleteMessageChannel,
  kv,
  listMessageChannels,
} from 'twenty-sdk/logic-function';

import { isDefined } from 'twenty-sdk/utils';

import { getLinkedinHistoryImportState } from 'src/logic-functions/utils/get-linkedin-history-import-state.util';
import { deleteLinkedinHistoryImportData } from 'src/logic-functions/utils/linkedin-history-import-kv.util';
import { removeLinkedinUnipileAccount } from 'src/logic-functions/utils/remove-linkedin-unipile-account.util';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';

export const removeLinkedinConnectionResources = async ({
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

  const historyImport = await getLinkedinHistoryImportState(connectedAccountId);

  if (isDefined(historyImport)) {
    await deleteLinkedinHistoryImportData({
      connectedAccountId,
      runId: historyImport.runId,
    });
  }

  // Settings stay with a kept channel, so a reconnect imports the same chats
  await Promise.all(
    (
      [
        'settings',
        'history-import',
        'recipient-options',
        'sales-lead-list-options',
        'sales-account-list-options',
      ] as const
    )
      .filter((kind) => shouldDeleteMessageChannels || kind !== 'settings')
      .map((kind) =>
        kv.delete(getLinkedinConnectionKvKey({ kind, connectedAccountId })),
      ),
  );

  if (isNonEmptyString(unipileAccountId)) {
    await removeLinkedinUnipileAccount(unipileAccountId);
  }
};
