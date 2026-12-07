import { UnipileAccounts } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';

export const setUnipileAccountWorkspaceId = async ({
  accountId,
  workspaceId,
}: {
  accountId: string;
  workspaceId: string;
}): Promise<void> => {
  await new UnipileAccounts().updateAccount({
    ...getUnipileRequestOptions(),
    path: { account_id: accountId },
    body: { metadata: { workspaceId } },
  });
};
