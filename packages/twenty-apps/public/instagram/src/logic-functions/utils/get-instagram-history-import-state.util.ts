import { kv } from 'twenty-sdk/logic-function';

import { getInstagramConnectionKvKey } from 'src/logic-functions/utils/get-instagram-connection-kv-key.util';
import { type InstagramHistoryImportState } from 'src/types/instagram-history-import-state.type';

export const getInstagramHistoryImportState = (
  connectedAccountId: string,
): Promise<InstagramHistoryImportState | null> =>
  kv.get<InstagramHistoryImportState>(
    getInstagramConnectionKvKey({ kind: 'history-import', connectedAccountId }),
  );
