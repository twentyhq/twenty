import { isNonEmptyString, isNumber, isUndefined } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import {
  kv,
  listConnections,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import {
  ALLO_FORGET_CONNECTION_PAGE_DELAY_MILLISECONDS,
  ALLO_FORGET_CONNECTION_PAGE_SIZE,
} from 'src/constants/allo-forget-connection.constant';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  type AlloForgetConnectionPage,
  type AlloForgottenObjectName,
  enqueueAlloForgetConnectionPageOrThrow,
} from 'src/logic-functions/utils/enqueue-allo-forget-connection-page-or-throw.util';
import { getAlloCompanyIdKey } from 'src/logic-functions/utils/get-allo-company-id-key.util';
import { getAlloCompanyOwnerKey } from 'src/logic-functions/utils/get-allo-company-owner-key.util';
import { getAlloPersonIdKey } from 'src/logic-functions/utils/get-allo-person-id-key.util';
import { getAlloPersonOwnerKey } from 'src/logic-functions/utils/get-allo-person-owner-key.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloForgetConnectionResult =
  | { success: true; recordCount: number; isNextPageQueued: boolean }
  | { success: false; error: string };

type AlloRecordKeys = {
  idKey: string;
  getOwnerKey: (alloId: string) => string;
};

const getAlloRecordKeys = ({
  connectedAccountId,
  objectName,
  recordId,
}: {
  connectedAccountId: string;
  objectName: AlloForgottenObjectName;
  recordId: string;
}): AlloRecordKeys => {
  if (objectName === 'people') {
    return {
      idKey: getAlloPersonIdKey({ connectedAccountId, personId: recordId }),
      getOwnerKey: (alloPersonId) =>
        getAlloPersonOwnerKey({ connectedAccountId, alloPersonId }),
    };
  }

  return {
    idKey: getAlloCompanyIdKey({ connectedAccountId, companyId: recordId }),
    getOwnerKey: (alloCompanyId) =>
      getAlloCompanyOwnerKey({ connectedAccountId, alloCompanyId }),
  };
};

const isAlloForgetConnectionPage = (
  payload: Partial<Record<keyof AlloForgetConnectionPage, unknown>>,
): payload is AlloForgetConnectionPage =>
  isNonEmptyString(payload.connectedAccountId) &&
  isNonEmptyString(payload.runId) &&
  (payload.objectName === 'people' || payload.objectName === 'companies') &&
  isNumber(payload.page) &&
  Number.isSafeInteger(payload.page) &&
  payload.page >= 1 &&
  (isUndefined(payload.after) || isNonEmptyString(payload.after));

const queryRecordPageOrThrow = async ({
  objectName,
  after,
}: Pick<AlloForgetConnectionPage, 'objectName' | 'after'>) => {
  const selection = {
    __args: {
      // Trashed records keep their keys too
      filter: {
        or: [{ deletedAt: { is: 'NULL' } }, { deletedAt: { is: 'NOT_NULL' } }],
      },
      first: ALLO_FORGET_CONNECTION_PAGE_SIZE,
      ...(isDefined(after) ? { after } : {}),
    },
    edges: { node: { id: true } },
    pageInfo: { hasNextPage: true, endCursor: true },
  };
  const client = new CoreApiClient();

  if (objectName === 'people') {
    const { people } = await client.query({ people: selection });

    return people;
  }

  const { companies } = await client.query({ companies: selection });

  return companies;
};

const readRecordIdsOrThrow = async ({
  objectName,
  after,
}: Pick<AlloForgetConnectionPage, 'objectName' | 'after'>): Promise<{
  recordIds: string[];
  endCursor?: string;
}> => {
  const connection = await queryRecordPageOrThrow({ objectName, after });

  if (!isDefined(connection)) {
    throw new AlloSyncError({
      message: `${objectName} query returned no connection`,
    });
  }

  const { hasNextPage, endCursor } = connection.pageInfo;

  if (hasNextPage && !isNonEmptyString(endCursor)) {
    throw new AlloSyncError({
      message: `${objectName} query has a next page but no cursor`,
    });
  }

  return {
    recordIds: connection.edges.map(
      (edge: { node: { id: string } }) => edge.node.id,
    ),
    endCursor: hasNextPage ? endCursor : undefined,
  };
};

// Disconnecting clears the key but keeps the connection, which can be reconnected under the same id
const isConnectionReconnectedOrThrow = async (
  connectedAccountId: string,
): Promise<boolean> => {
  const connections = await listConnections({
    providerName: ALLO_CONNECTION_PROVIDER_NAME,
  });

  return connections.some(
    ({ id, accessToken }) =>
      id === connectedAccountId && isNonEmptyString(accessToken),
  );
};

const forgetRecordOrThrow = async ({
  idKey,
  getOwnerKey,
}: AlloRecordKeys): Promise<void> => {
  const alloId = await kv.get<string>(idKey);

  if (!isNonEmptyString(alloId)) {
    return;
  }

  await kv.delete(getOwnerKey(alloId));
  await kv.delete(idKey);
};

const forgetConnectionPageOrThrow = async ({
  connectedAccountId,
  runId,
  objectName,
  page,
  after,
}: AlloForgetConnectionPage): Promise<AlloForgetConnectionResult> => {
  if (await isConnectionReconnectedOrThrow(connectedAccountId)) {
    return { success: true, recordCount: 0, isNextPageQueued: false };
  }

  const { recordIds, endCursor } = await readRecordIdsOrThrow({
    objectName,
    after,
  });

  for (const recordId of recordIds) {
    await forgetRecordOrThrow(
      getAlloRecordKeys({ connectedAccountId, objectName, recordId }),
    );
  }

  if (isDefined(endCursor)) {
    await enqueueAlloForgetConnectionPageOrThrow({
      connectedAccountId,
      runId,
      objectName,
      page: page + 1,
      after: endCursor,
      delayMilliseconds: ALLO_FORGET_CONNECTION_PAGE_DELAY_MILLISECONDS,
    });

    return {
      success: true,
      recordCount: recordIds.length,
      isNextPageQueued: true,
    };
  }

  if (objectName === 'people') {
    await enqueueAlloForgetConnectionPageOrThrow({
      connectedAccountId,
      runId,
      objectName: 'companies',
      page: 1,
      delayMilliseconds: ALLO_FORGET_CONNECTION_PAGE_DELAY_MILLISECONDS,
    });

    return {
      success: true,
      recordCount: recordIds.length,
      isNextPageQueued: true,
    };
  }

  return {
    success: true,
    recordCount: recordIds.length,
    isNextPageQueued: false,
  };
};

export const alloForgetConnectionHandler = async (
  payload: Partial<Record<keyof AlloForgetConnectionPage, unknown>>,
): Promise<AlloForgetConnectionResult> => {
  if (!isAlloForgetConnectionPage(payload)) {
    return { success: false, error: 'Invalid Allo forget connection job' };
  }

  try {
    return await forgetConnectionPageOrThrow(payload);
  } catch (error) {
    throw new RetryableLogicFunctionError(
      `[allo] Could not forget page ${payload.page} of ${payload.objectName} for Allo connection ${payload.connectedAccountId}: ${toErrorMessage(error)}`,
    );
  }
};
