import { UnipileUsers } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const cancelUnipileRelationRequest = async ({
  accountId,
  requestId,
}: {
  accountId: string;
  requestId: string;
}): Promise<void> => {
  await requestUnipile(
    'cancel relation request',
    () =>
      new UnipileUsers().cancelRelationRequest({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, request_id: requestId },
      }),
    { deadlineAtMs: Date.now() },
  );
};
