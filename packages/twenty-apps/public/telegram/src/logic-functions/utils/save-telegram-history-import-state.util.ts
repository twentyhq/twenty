import { kv } from 'twenty-sdk/logic-function';

import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const saveTelegramHistoryImportState = ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: TelegramHistoryImportState;
}): Promise<void> =>
  kv.set(
    getTelegramConnectionKvKey({ kind: 'history-import', connectedAccountId }),
    state,
  );
