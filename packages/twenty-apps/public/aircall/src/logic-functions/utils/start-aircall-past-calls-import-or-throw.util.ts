import { enqueueAircallPastCallsPageOrThrow } from 'src/logic-functions/utils/enqueue-aircall-past-calls-page-or-throw.util';

const PAST_CALLS_DAYS = 30;
const SECONDS_PER_DAY = 86_400;
const MILLISECONDS_PER_SECOND = 1000;

export const startAircallPastCallsImportOrThrow = async (
  connectedAccountId: string,
): Promise<void> => {
  const toUnixSeconds = Math.floor(Date.now() / MILLISECONDS_PER_SECOND);

  await enqueueAircallPastCallsPageOrThrow({
    connectedAccountId,
    fromUnixSeconds: toUnixSeconds - PAST_CALLS_DAYS * SECONDS_PER_DAY,
    toUnixSeconds,
    page: 1,
  });
};
