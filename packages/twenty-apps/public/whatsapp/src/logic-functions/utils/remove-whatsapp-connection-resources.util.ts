import { isNonEmptyString } from '@sniptt/guards';
import {
  deleteMessageChannel,
  kv,
  listMessageChannels,
} from 'twenty-sdk/logic-function';

import { isDefined } from 'twenty-sdk/utils';

import { getWhatsappHistoryImportState } from 'src/logic-functions/utils/get-whatsapp-history-import-state.util';
import { deleteWhatsappHistoryImportData } from 'src/logic-functions/utils/whatsapp-history-import-kv.util';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';
import { removeWhatsappUnipileAccount } from 'src/logic-functions/utils/remove-whatsapp-unipile-account.util';

export const removeWhatsappConnectionResources = async ({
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

  const historyImport = await getWhatsappHistoryImportState(connectedAccountId);

  if (isDefined(historyImport)) {
    await deleteWhatsappHistoryImportData({
      connectedAccountId,
      runId: historyImport.runId,
    });
  }

  // Settings stay with a kept channel, so a reconnect imports the same chats
  await Promise.all(
    (['settings', 'history-import'] as const)
      .filter((kind) => shouldDeleteMessageChannels || kind !== 'settings')
      .map((kind) =>
        kv.delete(getWhatsappConnectionKvKey({ kind, connectedAccountId })),
      ),
  );

  if (isNonEmptyString(unipileAccountId)) {
    await removeWhatsappUnipileAccount(unipileAccountId);
  }
};
