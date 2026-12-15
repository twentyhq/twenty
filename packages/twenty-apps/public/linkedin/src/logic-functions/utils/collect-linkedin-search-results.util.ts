import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { consumeLinkedinProfileLookupOrThrow } from 'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util';
import { type UnipilePage } from 'src/unipile/types/unipile-page.type';

export const collectLinkedinSearchResults = async <TResult>({
  unipileAccountId,
  maxResults,
  fetchPage,
}: {
  unipileAccountId: string;
  maxResults: number;
  fetchPage: (cursor: string | undefined) => Promise<UnipilePage<TResult>>;
}): Promise<{ results: TResult[]; totalCount: number | null }> => {
  const results: TResult[] = [];
  let cursor: string | undefined;
  let totalCount: number | null = null;

  do {
    await consumeLinkedinProfileLookupOrThrow({
      unipileAccountId,
      dailyLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
    });

    const page = await fetchPage(cursor);

    results.push(...page.items);
    totalCount = page.totalCount ?? totalCount;
    cursor = page.nextCursor;
  } while (isDefined(cursor) && results.length < maxResults);

  return { results: results.slice(0, maxResults), totalCount };
};
