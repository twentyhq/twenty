import { kv } from 'twenty-sdk/logic-function';

import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const getMessengerHistoryImportState = (
  connectedAccountId: string,
): Promise<MessengerHistoryImportState | null> =>
  kv.get<MessengerHistoryImportState>(
    getMessengerConnectionKvKey({ kind: 'history-import', connectedAccountId }),
  );
