import { kv } from 'twenty-sdk/logic-function';

import { getMessengerConnectionKvKey } from 'src/logic-functions/utils/get-messenger-connection-kv-key.util';
import { type MessengerHistoryImportState } from 'src/types/messenger-history-import-state.type';

export const saveMessengerHistoryImportState = ({
  connectedAccountId,
  state,
}: {
  connectedAccountId: string;
  state: MessengerHistoryImportState;
}): Promise<void> =>
  kv.set(
    getMessengerConnectionKvKey({ kind: 'history-import', connectedAccountId }),
    state,
  );
