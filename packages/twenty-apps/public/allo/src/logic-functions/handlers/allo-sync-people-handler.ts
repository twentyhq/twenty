import {
  isNonEmptyArray,
  isNonEmptyString,
  isNumber,
  isUndefined,
} from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { kv, RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_PUSH_RECORDS_PER_JOB } from 'src/constants/allo-push.constant';
import { ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS } from 'src/constants/allo-sync-people.constant';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { enqueueAlloPushPeopleJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import {
  type AlloSyncPeoplePage,
  enqueueAlloSyncPeoplePageOrThrow,
} from 'src/logic-functions/utils/enqueue-allo-sync-people-page-or-throw.util';
import { getAlloPeopleSyncRunKey } from 'src/logic-functions/utils/get-allo-people-sync-run-key.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

type AlloSyncPeopleResult =
  | { success: true; queuedPersonCount: number; isNextPageQueued: boolean }
  | { success: false; error: string };

const isAlloSyncPeoplePage = (
  payload: Partial<Record<keyof AlloSyncPeoplePage, unknown>>,
): payload is AlloSyncPeoplePage =>
  isNonEmptyString(payload.connectedAccountId) &&
  isNonEmptyString(payload.runId) &&
  isNumber(payload.page) &&
  Number.isSafeInteger(payload.page) &&
  payload.page >= 1 &&
  (isUndefined(payload.after) || isNonEmptyString(payload.after));

const readPersonIdsWithPhoneOrThrow = async (
  after: string | undefined,
): Promise<{ personIds: string[]; endCursor?: string }> => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        // Narrows the pages only: buildAlloPerson decides who is sent
        filter: {
          or: [
            { phones: { primaryPhoneNumber: { neq: '' } } },
            { phones: { additionalPhones: { like: '%number%' } } },
          ],
        },
        first: ALLO_PUSH_RECORDS_PER_JOB,
        ...(isDefined(after) ? { after } : {}),
      },
      edges: { node: { id: true } },
      pageInfo: { hasNextPage: true, endCursor: true },
    },
  });

  if (!isDefined(people)) {
    throw new AlloSyncError({ message: 'People query returned no connection' });
  }

  const { hasNextPage, endCursor } = people.pageInfo;

  if (hasNextPage && !isNonEmptyString(endCursor)) {
    throw new AlloSyncError({
      message: 'People query has a next page but no cursor',
    });
  }

  return {
    personIds: people.edges.map(
      (edge: { node: { id: string } }) => edge.node.id,
    ),
    endCursor: hasNextPage ? endCursor : undefined,
  };
};

const isLatestRunOrThrow = async ({
  connectedAccountId,
  runId,
}: Pick<
  AlloSyncPeoplePage,
  'connectedAccountId' | 'runId'
>): Promise<boolean> =>
  (await kv.get<string>(getAlloPeopleSyncRunKey(connectedAccountId))) === runId;

const syncPeoplePageOrThrow = async ({
  connectedAccountId,
  runId,
  page,
  after,
}: AlloSyncPeoplePage): Promise<AlloSyncPeopleResult> => {
  if (
    !resolveAlloSettings(process.env).isContactSyncEnabled ||
    !(await isLatestRunOrThrow({ connectedAccountId, runId }))
  ) {
    console.log(
      `[allo] Contact sync page ${page} skipped for Allo connection ${connectedAccountId}: the setting is off or a newer sync started`,
    );

    return { success: true, queuedPersonCount: 0, isNextPageQueued: false };
  }

  const { personIds, endCursor } = await readPersonIdsWithPhoneOrThrow(after);

  if (isNonEmptyArray(personIds)) {
    await enqueueAlloPushPeopleJobsOrThrow({
      chainId: `sync-${runId}-${page}`,
      connectedAccountId,
      personIds,
      attempt: 1,
    });
  }

  const isNextPageQueued = isDefined(endCursor);

  if (isNextPageQueued) {
    await enqueueAlloSyncPeoplePageOrThrow({
      connectedAccountId,
      runId,
      page: page + 1,
      after: endCursor,
      delayMilliseconds: ALLO_SYNC_PEOPLE_PAGE_DELAY_MILLISECONDS,
    });
  }

  console.log(
    `[allo] Contact sync page ${page}${isNextPageQueued ? '' : ' (last)'}: ${personIds.length} people with a phone number queued for Allo connection ${connectedAccountId}`,
  );

  return {
    success: true,
    queuedPersonCount: personIds.length,
    isNextPageQueued,
  };
};

export const alloSyncPeopleHandler = async (
  payload: Partial<Record<keyof AlloSyncPeoplePage, unknown>>,
): Promise<AlloSyncPeopleResult> => {
  if (!isAlloSyncPeoplePage(payload)) {
    return { success: false, error: 'Invalid Allo people sync job' };
  }

  try {
    return await syncPeoplePageOrThrow(payload);
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not queue page ${payload.page} of people for Allo connection ${payload.connectedAccountId}: ${toErrorMessage(error)}`,
    );
  }
};
