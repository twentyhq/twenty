import {
  type PerformClassicCompaniesSearchData,
  type PerformClassicCompaniesSearchResponse,
  UnipileLinkedIn,
} from '@unipile/sdk';

import { type UnipilePage } from 'src/unipile/types/unipile-page.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const searchUnipileCompanies = async ({
  accountId,
  filters,
  cursor,
  deadlineAtMs,
}: {
  accountId: string;
  filters: NonNullable<PerformClassicCompaniesSearchData['body']>;
  cursor?: string;
  deadlineAtMs?: number;
}): Promise<
  UnipilePage<PerformClassicCompaniesSearchResponse['data'][number]>
> => {
  const { data } = await requestUnipile(
    'search companies',
    () =>
      new UnipileLinkedIn().performClassicCompaniesSearch({
        ...getUnipileRequestOptions(),
        path: { account_id: accountId },
        query: { cursor },
        body: filters,
      }),
    { deadlineAtMs },
  );

  return {
    items: data.data,
    nextCursor: data.next_cursor,
    totalCount: data.total_count,
  };
};
