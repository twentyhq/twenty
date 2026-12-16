import { UnipileLinkedIn } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

const UNIPILE_SALES_LISTS_LIMIT = 100;

export const listUnipileSalesLists = async ({
  accountId,
  kind,
  deadlineAtMs,
}: {
  accountId: string;
  kind: 'lead' | 'account';
  deadlineAtMs?: number;
}): Promise<{ id: string; name: string }[]> => {
  const options = {
    ...getUnipileRequestOptions(),
    path: { account_id: accountId },
    query: { limit: UNIPILE_SALES_LISTS_LIMIT },
  };
  const requestName = `list sales navigator ${kind} lists`;

  if (kind === 'lead') {
    const { data } = await requestUnipile(
      requestName,
      () => new UnipileLinkedIn().getSalesLeadLists(options),
      { deadlineAtMs },
    );

    return data.data.map(({ id, name }) => ({ id, name }));
  }

  const { data } = await requestUnipile(
    requestName,
    () => new UnipileLinkedIn().getSalesAccountLists(options),
    { deadlineAtMs },
  );

  return data.data.map(({ id, name }) => ({ id, name }));
};
