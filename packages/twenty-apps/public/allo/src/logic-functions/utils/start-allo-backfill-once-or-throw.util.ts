import { ALLO_BACKFILL_DAYS } from 'src/constants/allo-backfill-days.constant';
import { enqueueAlloBackfillPageOrThrow } from 'src/logic-functions/utils/enqueue-allo-backfill-page-or-throw.util';
import { runOnceOrThrow } from 'src/logic-functions/utils/run-once-or-throw.util';

const MILLISECONDS_PER_DAY = 86_400_000;

const toAlloDate = (time: number): string =>
  new Date(time).toISOString().slice(0, 10);

export const startAlloBackfillOnceOrThrow = async ({
  connectedAccountId,
  now,
}: {
  connectedAccountId: string;
  now: number;
}): Promise<void> =>
  runOnceOrThrow({
    onceKey: `allo-backfill:${connectedAccountId}`,
    runOrThrow: () =>
      enqueueAlloBackfillPageOrThrow({
        connectedAccountId,
        from: toAlloDate(now - ALLO_BACKFILL_DAYS * MILLISECONDS_PER_DAY),
        // Allo filters on whole days in an unstated timezone, so the range runs a day past today
        to: toAlloDate(now + MILLISECONDS_PER_DAY),
        page: 1,
      }),
  });
