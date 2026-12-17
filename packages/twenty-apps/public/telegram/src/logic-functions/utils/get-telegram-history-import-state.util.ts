import { kv } from 'twenty-sdk/logic-function';

import { getTelegramConnectionKvKey } from 'src/logic-functions/utils/get-telegram-connection-kv-key.util';
import { type TelegramHistoryImportState } from 'src/types/telegram-history-import-state.type';

export const getTelegramHistoryImportState = (
  connectedAccountId: string,
): Promise<TelegramHistoryImportState | null> =>
  kv.get<TelegramHistoryImportState>(
    getTelegramConnectionKvKey({ kind: 'history-import', connectedAccountId }),
  );
