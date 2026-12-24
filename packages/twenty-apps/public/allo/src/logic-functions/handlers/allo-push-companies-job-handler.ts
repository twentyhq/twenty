import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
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
import { getAlloPushRetryDelayMilliseconds } from 'src/logic-functions/utils/get-allo-push-retry-delay-milliseconds.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloRecordRefusedError } from 'src/logic-functions/utils/is-allo-record-refused-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

type KnownCompany = PushableCompanyRecord & { alloCompanyId: string };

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

const readKnownCompaniesOrThrow = async (
  companyIds: string[],
): Promise<KnownCompany[]> => {
  const { companies } = await new CoreApiClient({ runAs: 'application' }).query(
    {
      companies: {
        __args: {
          filter: { id: { in: companyIds }, alloCompanyId: { is: 'NOT_NULL' } },
          first: companyIds.length,
        },
        edges: {
          node: {
            id: true,
            alloCompanyId: true,
            name: true,
            domainName: { primaryLinkUrl: true },
          },
        },
      },
    },
  );

  if (!isDefined(companies)) {
    throw new AlloSyncError({
      message: 'Companies query returned no connection',
    });
  }

  return companies.edges
    .map((edge: { node: PushableCompanyRecord }) => edge.node)
    .filter((company: PushableCompanyRecord): company is KnownCompany =>
      isNonEmptyString(company.alloCompanyId),
    );
};

const updateCompanyUnlessRefusedOrThrow = async ({
  companyPushService,
  company,
}: {
  companyPushService: AlloCompanyPushService;
  company: KnownCompany;
}): Promise<boolean> => {
  const alloCompany = buildAlloCompany(company);

  if (!isDefined(alloCompany)) {
    console.warn(`[allo] Skipped company ${company.id}: it has no name`);

    return false;
  }

  try {
    const outcome = await companyPushService.updateAlloCompanyOrThrow({
      companyId: company.id,
      alloCompanyId: company.alloCompanyId,
      company: alloCompany,
    });

    if (outcome === 'not-in-allo') {
      console.warn(
        `[allo] Skipped company ${company.id}: deleted in Allo, its next person push saves it again`,
      );

      return false;
    }

    return true;
  } catch (error) {
    if (!isAlloRecordRefusedError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused company ${company.id}: ${toErrorMessage(error)}`,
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

  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    console.log(
      `[allo] ${payload.companyIds.length} queued companies not sent: the contact sync is off`,
    );

    return { success: true, updatedCompanyCount: 0 };
  }

  const { chainId, connectedAccountId, companyIds, attempt } = payload;
  let pendingCompanyIds = companyIds;
  let updatedCompanyCount = 0;

  try {
    const knownCompanies = await readKnownCompaniesOrThrow(companyIds);

    pendingCompanyIds = knownCompanies.map(({ id }) => id);

    if (!isNonEmptyArray(pendingCompanyIds)) {
      return { success: true, updatedCompanyCount };
    }

    const companyPushService = new AlloCompanyPushService(
      await new AlloWebhookRegistrationService(
        connectedAccountId,
      ).getAlloApiServiceOrThrow(),
    );

    for (const company of knownCompanies) {
      if (
        await updateCompanyUnlessRefusedOrThrow({ companyPushService, company })
      ) {
        updatedCompanyCount += 1;
      }

      pendingCompanyIds = pendingCompanyIds.slice(1);
    }

    console.log(
      `[allo] Sent ${updatedCompanyCount} of ${knownCompanies.length} companies to Allo connection ${connectedAccountId}`,
    );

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

    console.warn(
      `${message}. Sent ${updatedCompanyCount} companies, attempt ${attempt + 1} of ${ALLO_PUSH_MAX_ATTEMPTS} is scheduled for the remaining ${pendingCompanyIds.length}`,
    );

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
