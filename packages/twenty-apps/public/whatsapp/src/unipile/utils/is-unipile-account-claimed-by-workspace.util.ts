import { kv } from 'twenty-sdk/logic-function';

import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const isUnipileAccountClaimedByWorkspace = async ({
  accountId,
  workspaceId,
}: {
  accountId: string;
  workspaceId: string;
}): Promise<boolean> =>
  (await kv.get<string>(getUnipileAccountClaimKey(accountId), {
    scope: 'SERVER',
  })) === workspaceId;
