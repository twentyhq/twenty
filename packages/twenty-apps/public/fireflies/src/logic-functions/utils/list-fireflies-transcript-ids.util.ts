import { FIREFLIES_BACKFILL_MAX_PAGE_COUNT } from 'src/logic-functions/constants/fireflies-backfill-max-page-count.constant';
import { FIREFLIES_BACKFILL_PAGE_SIZE } from 'src/logic-functions/constants/fireflies-backfill-page-size.constant';
import { FIREFLIES_LISTING_MAX_RATE_LIMIT_WAIT_MILLISECONDS } from 'src/logic-functions/constants/fireflies-listing-max-rate-limit-wait-milliseconds.constant';
import { type ListFirefliesTranscriptIdsResult } from 'src/logic-functions/types/list-fireflies-transcript-ids-result.type';
import { listFirefliesTranscripts } from 'src/logic-functions/utils/list-fireflies-transcripts.util';
import { isDefined } from 'src/utils/is-defined';
import { sleepForMilliseconds } from 'src/utils/sleep-for-milliseconds.util';

export const listFirefliesTranscriptIds = async ({
  apiKey,
  fromDate,
  toDate,
}: {
  apiKey: string;
  fromDate: string;
  toDate: string;
}): Promise<ListFirefliesTranscriptIdsResult> => {
  const transcriptIds: string[] = [];
  let skip = 0;
  let totalRateLimitWaitMilliseconds = 0;
  let pageIndex = 0;

  while (pageIndex < FIREFLIES_BACKFILL_MAX_PAGE_COUNT) {
    const listFirefliesTranscriptsResult = await listFirefliesTranscripts({
      apiKey,
      fromDate,
      toDate,
      limit: FIREFLIES_BACKFILL_PAGE_SIZE,
      skip,
    });

    if (!listFirefliesTranscriptsResult.ok) {
      const { retryAfterMilliseconds } = listFirefliesTranscriptsResult;

      if (
        isDefined(retryAfterMilliseconds) &&
        totalRateLimitWaitMilliseconds + retryAfterMilliseconds <=
          FIREFLIES_LISTING_MAX_RATE_LIMIT_WAIT_MILLISECONDS
      ) {
        totalRateLimitWaitMilliseconds += retryAfterMilliseconds;
        await sleepForMilliseconds(retryAfterMilliseconds);
        continue;
      }

      return {
        ok: false,
        status: listFirefliesTranscriptsResult.status,
        errorMessage: listFirefliesTranscriptsResult.errorMessage,
        retryAfterMilliseconds,
      };
    }

    transcriptIds.push(
      ...listFirefliesTranscriptsResult.data.map(
        (firefliesCallSummary) => firefliesCallSummary.id,
      ),
    );

    if (
      listFirefliesTranscriptsResult.data.length < FIREFLIES_BACKFILL_PAGE_SIZE
    ) {
      return { ok: true, transcriptIds };
    }

    skip += listFirefliesTranscriptsResult.data.length;
    pageIndex++;
  }

  return {
    ok: false,
    status: 0,
    errorMessage: `Fireflies backfill listing exceeded ${FIREFLIES_BACKFILL_MAX_PAGE_COUNT} pages`,
  };
};
