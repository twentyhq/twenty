import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_BACKFILL_DAYS } from 'src/constants/allo-backfill-days.constant';
import { enqueueAlloBackfillPageOrThrow } from 'src/logic-functions/utils/enqueue-allo-backfill-page-or-throw.util';

const MILLISECONDS_PER_DAY = 86_400_000;

const toAlloDate = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

// Flagged only once queued, so a retried connection hook still starts it
export const startAlloBackfillOnceOrThrow = async ({
  connectedAccountId,
  now,
}: {
  connectedAccountId: string;
  now: number;
}): Promise<void> => {
  const backfillKey = `allo-backfill:${connectedAccountId}`;

  if (isDefined(await kv.get(backfillKey))) {
    return;
  }

  await enqueueAlloBackfillPageOrThrow({
    connectedAccountId,
    from: toAlloDate(now - ALLO_BACKFILL_DAYS * MILLISECONDS_PER_DAY),
    // Allo filters on whole days in an unstated timezone, so the range runs a day past today
    to: toAlloDate(now + MILLISECONDS_PER_DAY),
    page: 1,
  });
  await kv.set(backfillKey, true);
};
