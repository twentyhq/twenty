import { kv } from 'twenty-sdk/logic-function';

import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const getUnipileAccountClaimingWorkspaceId = (
  accountId: string,
): Promise<string | null> =>
  kv.get<string>(getUnipileAccountClaimKey(accountId), { scope: 'SERVER' });
