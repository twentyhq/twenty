import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { kv, RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_PUSH_MAX_ATTEMPTS,
  ALLO_PUSH_RECORDS_PER_JOB,
} from 'src/constants/allo-push.constant';
import { AlloCompanyPushService } from 'src/logic-functions/services/allo-company-push.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  buildAlloCompany,
  type PushableCompanyRecord,
} from 'src/logic-functions/utils/build-allo-company.util';
import {
  type AlloPushCompaniesJobPayload,
  enqueueAlloPushCompaniesJobsOrThrow,
} from 'src/logic-functions/utils/enqueue-allo-push-companies-jobs-or-throw.util';
import { getAlloCompanyIdKey } from 'src/logic-functions/utils/get-allo-company-id-key.util';
import { getAlloPushRetryDelayMilliseconds } from 'src/logic-functions/utils/get-allo-push-retry-delay-milliseconds.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloRecordRefusedError } from 'src/logic-functions/utils/is-allo-record-refused-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type KnownCompany = { companyId: string; alloCompanyId: string };

type AlloPushCompaniesJobResult =
  | { success: true; updatedCompanyCount: number }
  | { success: false; error: string; nextAttempt?: number };

const isAlloPushCompaniesJobPayload = (
  payload: Partial<Record<keyof AlloPushCompaniesJobPayload, unknown>>,
): payload is AlloPushCompaniesJobPayload =>
  isNonEmptyString(payload.chainId) &&
  isNonEmptyString(payload.connectedAccountId) &&
  isNonEmptyArray(payload.companyIds) &&
  payload.companyIds.length <= ALLO_PUSH_RECORDS_PER_JOB &&
  payload.companyIds.every(isNonEmptyString) &&
  isNumber(payload.attempt) &&
  Number.isInteger(payload.attempt) &&
  payload.attempt >= 1;

const findKnownCompaniesOrThrow = async ({
  connectedAccountId,
  companyIds,
}: Pick<
  AlloPushCompaniesJobPayload,
  'connectedAccountId' | 'companyIds'
>): Promise<KnownCompany[]> => {
  const knownCompanies: KnownCompany[] = [];

  for (const companyId of companyIds) {
    const alloCompanyId = await kv.get<string>(
      getAlloCompanyIdKey({ connectedAccountId, companyId }),
    );

    if (isNonEmptyString(alloCompanyId)) {
      knownCompanies.push({ companyId, alloCompanyId });
    }
  }

  return knownCompanies;
};

const readCompaniesOrThrow = async (
  companyIds: string[],
): Promise<Map<string, PushableCompanyRecord>> => {
  const { companies } = await new CoreApiClient().query({
    companies: {
      __args: { filter: { id: { in: companyIds } }, first: companyIds.length },
      edges: {
        node: { id: true, name: true, domainName: { primaryLinkUrl: true } },
      },
    },
  });

  if (!isDefined(companies)) {
    throw new AlloSyncError({
      message: 'Companies query returned no connection',
    });
  }

  return new Map(
    companies.edges.map((edge: { node: PushableCompanyRecord }) => [
      edge.node.id,
      edge.node,
    ]),
  );
};

const updateCompanyUnlessRefusedOrThrow = async ({
  companyPushService,
  knownCompany,
  company,
}: {
  companyPushService: AlloCompanyPushService;
  knownCompany: KnownCompany;
  company: PushableCompanyRecord | undefined;
}): Promise<boolean> => {
  if (!isDefined(company)) {
    console.warn(
      `[allo] Skipped company ${knownCompany.companyId}: deleted in Twenty`,
    );

    return false;
  }

  const alloCompany = buildAlloCompany(company);

  if (!isDefined(alloCompany)) {
    console.warn(
      `[allo] Skipped company ${knownCompany.companyId}: it has no name`,
    );

    return false;
  }

  try {
    const outcome = await companyPushService.updateAlloCompanyOrThrow({
      ...knownCompany,
      company: alloCompany,
    });

    if (outcome === 'not-in-allo') {
      console.warn(
        `[allo] Skipped company ${knownCompany.companyId}: deleted in Allo, its next person push saves it again`,
      );

      return false;
    }

    return true;
  } catch (error) {
    if (!isAlloRecordRefusedError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused company ${knownCompany.companyId}: ${toErrorMessage(error)}`,
    );

    return false;
  }
};

export const alloPushCompaniesJobHandler = async (
  payload: Partial<Record<keyof AlloPushCompaniesJobPayload, unknown>>,
): Promise<AlloPushCompaniesJobResult> => {
  if (!isAlloPushCompaniesJobPayload(payload)) {
    return { success: false, error: 'Invalid Allo company push job' };
  }

  const { chainId, connectedAccountId, companyIds, attempt } = payload;
  let pendingCompanyIds = companyIds;
  let updatedCompanyCount = 0;

  try {
    const knownCompanies = await findKnownCompaniesOrThrow({
      connectedAccountId,
      companyIds,
    });

    pendingCompanyIds = knownCompanies.map(({ companyId }) => companyId);

    if (!isNonEmptyArray(pendingCompanyIds)) {
      return { success: true, updatedCompanyCount };
    }

    const companyPushService = new AlloCompanyPushService({
      connectedAccountId,
      alloApiService: await new AlloWebhookRegistrationService(
        connectedAccountId,
      ).getAlloApiServiceOrThrow(),
    });
    const companies = await readCompaniesOrThrow(pendingCompanyIds);

    for (const knownCompany of knownCompanies) {
      if (
        await updateCompanyUnlessRefusedOrThrow({
          companyPushService,
          knownCompany,
          company: companies.get(knownCompany.companyId),
        })
      ) {
        updatedCompanyCount += 1;
      }

      pendingCompanyIds = pendingCompanyIds.slice(1);
    }

    return { success: true, updatedCompanyCount };
  } catch (error) {
    const message = `[allo] Could not push companies to Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`;

    if (isAlloKeyRejectedError(error)) {
      console.error(message);

      return { success: false, error: message };
    }

    if (attempt >= ALLO_PUSH_MAX_ATTEMPTS) {
      throw new RetryableLogicFunctionError(message);
    }

    await enqueueAlloPushCompaniesJobsOrThrow({
      chainId,
      connectedAccountId,
      companyIds: pendingCompanyIds,
      attempt: attempt + 1,
      delayMilliseconds: getAlloPushRetryDelayMilliseconds(attempt),
    });

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
