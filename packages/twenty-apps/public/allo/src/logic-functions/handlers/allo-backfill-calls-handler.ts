import { isNonEmptyString, isNumber } from '@sniptt/guards';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_BACKFILL_MAX_PAGES } from 'src/constants/allo-backfill-max-pages.constant';
import { ALLO_BACKFILL_PAGE_SIZE } from 'src/constants/allo-backfill-page-size.constant';
import { AlloCallRecordingSyncService } from 'src/logic-functions/services/allo-call-recording-sync.service';
import {
  AlloCallSyncService,
  getAlloCallId,
} from 'src/logic-functions/services/allo-call-sync.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { type AlloBackfillPage } from 'src/logic-functions/types/allo-backfill-page.type';
import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { enqueueAlloBackfillPageOrThrow } from 'src/logic-functions/utils/enqueue-allo-backfill-page-or-throw.util';
import { isTransientAlloError } from 'src/logic-functions/utils/is-transient-allo-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloBackfillCallsResult =
  | {
      success: true;
      syncedCallCount: number;
      skippedCallCount: number;
      isNextPageQueued: boolean;
    }
  | { success: false; error: string };

const isAlloBackfillPage = (
  payload: Partial<Record<keyof AlloBackfillPage, unknown>>,
): payload is AlloBackfillPage =>
  isNonEmptyString(payload.connectedAccountId) &&
  isNonEmptyString(payload.from) &&
  isNonEmptyString(payload.to) &&
  isNumber(payload.page) &&
  Number.isSafeInteger(payload.page) &&
  payload.page >= 1;

const isPermanentAlloError = (error: unknown): boolean =>
  (error instanceof AlloInvalidResponseError ||
    error instanceof AlloApiError) &&
  !isTransientAlloError(error);

const syncPastCallsOrThrow = async (
  calls: AlloCallCompletedEvent[],
): Promise<number> => {
  const callSyncService = new AlloCallSyncService();
  const recordingSyncService = new AlloCallRecordingSyncService();
  let syncedCallCount = 0;

  for (const call of calls) {
    const { outcome, personName } = await callSyncService.syncCallOrThrow({
      call,
      canCreatePerson: false,
    });

    if (outcome === 'SKIPPED_DELETED') {
      continue;
    }

    await recordingSyncService.syncRecordingOrThrow({
      call,
      callId: getAlloCallId(call.id),
      summary: call.summary,
      personName,
    });
    syncedCallCount += 1;
  }

  return syncedCallCount;
};

const queueNextPageOrThrow = async ({
  backfillPage,
  hasMore,
}: {
  backfillPage: AlloBackfillPage;
  hasMore: boolean;
}): Promise<boolean> => {
  if (!hasMore) {
    return false;
  }

  if (backfillPage.page >= ALLO_BACKFILL_MAX_PAGES) {
    console.warn(
      `[allo] Stopped importing past calls of Allo connection ${backfillPage.connectedAccountId} after ${ALLO_BACKFILL_MAX_PAGES} pages with more left in Allo`,
    );

    return false;
  }

  await enqueueAlloBackfillPageOrThrow({
    ...backfillPage,
    page: backfillPage.page + 1,
  });

  return true;
};

const backfillPageOrThrow = async (
  backfillPage: AlloBackfillPage,
): Promise<AlloBackfillCallsResult> => {
  const alloApiService = await new AlloWebhookRegistrationService(
    backfillPage.connectedAccountId,
  ).getAlloApiServiceOrThrow();
  const { calls, hasMore } = await alloApiService.searchCallsOrThrow({
    from: backfillPage.from,
    to: backfillPage.to,
    page: backfillPage.page,
    size: ALLO_BACKFILL_PAGE_SIZE,
  });
  // Queued before syncing, so a call that keeps failing here doesn't end the import
  const isNextPageQueued = await queueNextPageOrThrow({
    backfillPage,
    hasMore,
  });
  // A call the webhook already logged keeps what it wrote, answer time and audio included
  const loggedCallIds =
    await new AlloCallSyncService().findSyncedCallIdsOrThrow(
      calls.map((call) => call.id),
    );
  const syncedCallCount = await syncPastCallsOrThrow(
    calls.filter((call) => !loggedCallIds.has(getAlloCallId(call.id))),
  );

  return {
    success: true,
    syncedCallCount,
    skippedCallCount: calls.length - syncedCallCount,
    isNextPageQueued,
  };
};

export const alloBackfillCallsHandler = async (
  payload: Partial<Record<keyof AlloBackfillPage, unknown>>,
): Promise<AlloBackfillCallsResult> => {
  if (!isAlloBackfillPage(payload)) {
    return { success: false, error: 'Invalid Allo backfill job' };
  }

  try {
    return await backfillPageOrThrow(payload);
  } catch (error) {
    const message = `[allo] Could not import page ${payload.page} of past calls for Allo connection ${payload.connectedAccountId}: ${toErrorMessage(error)}`;

    if (isPermanentAlloError(error)) {
      console.error(message);

      return { success: false, error: message };
    }

    throw new RetryableLogicFunctionError(message);
  }
};
