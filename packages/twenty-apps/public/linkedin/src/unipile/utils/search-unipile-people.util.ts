import {
  type PerformClassicPeopleSearchData,
  type PerformClassicPeopleSearchResponse,
  UnipileLinkedIn,
} from '@unipile/sdk';

import { type UnipilePage } from 'src/unipile/types/unipile-page.type';
import { getUnipileRequestOptions } from 'src/unipile/utils/get-unipile-request-options.util';
import { requestUnipile } from 'src/unipile/utils/request-unipile.util';

export const searchUnipilePeople = async ({
  accountId,
  filters,
  cursor,
  deadlineAtMs,
}: {
  accountId: string;
  filters: NonNullable<PerformClassicPeopleSearchData['body']>;
  cursor?: string;
  deadlineAtMs?: number;
}): Promise<
  UnipilePage<PerformClassicPeopleSearchResponse['data'][number]>
> => {
  const { data } = await requestUnipile(
    'search people',
    () =>
      new UnipileLinkedIn().performClassicPeopleSearch({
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
