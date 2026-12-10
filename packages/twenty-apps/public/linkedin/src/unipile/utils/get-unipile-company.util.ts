import { UnipileLinkedIn } from '@unipile/sdk';

import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const getUnipileCompany = async ({
  accountId,
  companyId,
  deadlineAtMs,
}: {
  accountId: string;
  companyId: string;
  deadlineAtMs?: number;
}) => {
  const { data } = await requestUnipile(
    'get company profile',
    () =>
      new UnipileLinkedIn().getClassicCompanyProfile({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId, company_id: companyId },
      }),
    { deadlineAtMs },
  );

  return data;
};
