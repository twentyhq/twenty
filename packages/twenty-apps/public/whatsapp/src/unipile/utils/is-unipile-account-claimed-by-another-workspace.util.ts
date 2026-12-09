import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { getUnipileAccountClaimKey } from 'src/unipile/utils/get-unipile-account-claim-key.util';

export const isUnipileAccountClaimedByAnotherWorkspace = async ({
  accountId,
  workspaceId,
}: {
  accountId: string;
  workspaceId: string;
}): Promise<boolean> => {
  const claimingWorkspaceId = await kv.get<string>(
    getUnipileAccountClaimKey(accountId),
    { scope: 'SERVER' },
  );

  return (
    isNonEmptyString(claimingWorkspaceId) && claimingWorkspaceId !== workspaceId
  );
};
