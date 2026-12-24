import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_PUSH_MAX_ATTEMPTS,
  ALLO_PUSH_RECORDS_PER_JOB,
  ALLO_TWENTY_LINK_ATTRIBUTE_LABEL,
} from 'src/constants/allo-push.constant';
import { type AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloCompanyPushService } from 'src/logic-functions/services/allo-company-push.service';
import { AlloPersonPushService } from 'src/logic-functions/services/allo-person-push.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  buildAlloCompany,
  type PushableCompanyRecord,
} from 'src/logic-functions/utils/build-allo-company.util';
import {
  buildAlloPerson,
  type PushablePersonRecord,
} from 'src/logic-functions/utils/build-allo-person.util';
import {
  type AlloPushPeopleJobPayload,
  enqueueAlloPushPeopleJobsOrThrow,
} from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import { findWorkspaceBaseUrl } from 'src/logic-functions/utils/find-workspace-base-url.util';
import { getAlloPushRetryDelayMilliseconds } from 'src/logic-functions/utils/get-allo-push-retry-delay-milliseconds.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isAlloRecordRefusedError } from 'src/logic-functions/utils/is-allo-record-refused-error.util';
import { isPermanentAlloError } from 'src/logic-functions/utils/is-permanent-allo-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { resolveAlloSettings } from 'src/utils/resolve-allo-settings.util';

type PersonWithCompany = PushablePersonRecord & {
  alloContactId?: string | null;
  company?: PushableCompanyRecord | null;
};

type AlloPushPeopleJobResult =
  | { success: true; pushedPersonCount: number }
  | { success: false; error: string; nextAttempt?: number };

const readPeopleOrThrow = async (
  personIds: string[],
): Promise<PersonWithCompany[]> => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
          alloContactId: true,
          name: { firstName: true, lastName: true },
          jobTitle: true,
          emails: { primaryEmail: true, additionalEmails: true },
          phones: {
            primaryPhoneNumber: true,
            primaryPhoneCallingCode: true,
            additionalPhones: { number: true, callingCode: true },
          },
          company: {
            id: true,
            alloCompanyId: true,
            name: true,
            domainName: { primaryLinkUrl: true },
          },
        },
      },
    },
  });

  if (!isDefined(people)) {
    throw new AlloSyncError({ message: 'People query returned no connection' });
  }

  return people.edges.map((edge: { node: PersonWithCompany }) => edge.node);
};

type TwentyLinkTarget = { attributeKey: string; workspaceBaseUrl: string };

type PushServices = {
  personPushService: AlloPersonPushService;
  companyPushService: AlloCompanyPushService;
  twentyLinkTarget?: TwentyLinkTarget;
};

const findTwentyLinkTargetUnlessRefusedOrThrow = async (
  alloApiService: Pick<
    AlloApiService,
    'findOrCreateTextPersonAttributeKeyOrThrow'
  >,
): Promise<TwentyLinkTarget | undefined> => {
  const workspaceBaseUrl = await findWorkspaceBaseUrl();

  if (!isDefined(workspaceBaseUrl)) {
    console.warn(
      '[allo] The workspace has no URL, so Allo contacts get no Twenty link',
    );

    return undefined;
  }

  try {
    const attributeKey =
      await alloApiService.findOrCreateTextPersonAttributeKeyOrThrow(
        ALLO_TWENTY_LINK_ATTRIBUTE_LABEL,
      );

    return { attributeKey, workspaceBaseUrl };
  } catch (error) {
    // 401/403 too: Allo doesn't document this scope, and a revoked key still fails the person writes
    if (!isPermanentAlloError(error)) {
      throw error;
    }

    console.warn(
      `[allo] Allo refused the Twenty link field, so contacts get no link: ${toErrorMessage(error)}`,
    );

    return undefined;
  }
};

const findAlloCompanyIdUnlessRefusedOrThrow = async ({
  companyPushService,
  company,
}: Pick<PushServices, 'companyPushService'> &
  Pick<PersonWithCompany, 'company'>): Promise<string | null | undefined> => {
  if (!isDefined(company)) {
    return null;
  }

  const alloCompany = buildAlloCompany(company);

  if (!isDefined(alloCompany)) {
    return null;
  }

  try {
    return await companyPushService.findOrCreateAlloCompanyIdOrThrow({
      companyId: company.id,
      alloCompanyId: company.alloCompanyId ?? null,
      company: alloCompany,
    });
  } catch (error) {
    if (!isAlloRecordRefusedError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused company ${company.id}: ${toErrorMessage(error)}`,
    );

    return undefined;
  }
};

const buildTwentyLinkAttributes = ({
  twentyLinkTarget,
  personId,
}: Pick<PushServices, 'twentyLinkTarget'> & {
  personId: string;
}): Record<string, string> | undefined => {
  if (!isDefined(twentyLinkTarget)) {
    return undefined;
  }

  return {
    [twentyLinkTarget.attributeKey]: `${twentyLinkTarget.workspaceBaseUrl}/object/person/${personId}`,
  };
};

const pushPersonUnlessRefusedOrThrow = async ({
  personPushService,
  companyPushService,
  twentyLinkTarget,
  person,
}: PushServices & { person: PersonWithCompany }): Promise<boolean> => {
  const alloPerson = buildAlloPerson(person);

  if (!isDefined(alloPerson)) {
    console.warn(
      `[allo] Skipped person ${person.id}: no name, or no phone number with a country code`,
    );

    return false;
  }

  try {
    const alloCompanyId = await findAlloCompanyIdUnlessRefusedOrThrow({
      companyPushService,
      company: person.company,
    });

    await personPushService.pushPersonOrThrow({
      personId: person.id,
      alloContactId: person.alloContactId ?? null,
      person: {
        ...alloPerson,
        alloCompanyId,
        customAttributes: buildTwentyLinkAttributes({
          twentyLinkTarget,
          personId: person.id,
        }),
      },
    });

    return true;
  } catch (error) {
    if (!isAlloRecordRefusedError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused person ${person.id}: ${toErrorMessage(error)}`,
    );

    return false;
  }
};

const isAlloPushPeopleJobPayload = (
  payload: Partial<Record<keyof AlloPushPeopleJobPayload, unknown>>,
): payload is AlloPushPeopleJobPayload =>
  isNonEmptyString(payload.chainId) &&
  isNonEmptyString(payload.connectedAccountId) &&
  isNonEmptyArray(payload.personIds) &&
  payload.personIds.length <= ALLO_PUSH_RECORDS_PER_JOB &&
  payload.personIds.every(isNonEmptyString) &&
  isNumber(payload.attempt) &&
  Number.isInteger(payload.attempt) &&
  payload.attempt >= 1;

export const alloPushPeopleJobHandler = async (
  payload: Partial<Record<keyof AlloPushPeopleJobPayload, unknown>>,
): Promise<AlloPushPeopleJobResult> => {
  if (!isAlloPushPeopleJobPayload(payload)) {
    return { success: false, error: 'Invalid Allo people push job' };
  }

  if (!resolveAlloSettings(process.env).isContactSyncEnabled) {
    console.log(
      `[allo] ${payload.personIds.length} queued people not sent: the contact sync is off`,
    );

    return { success: true, pushedPersonCount: 0 };
  }

  const { chainId, connectedAccountId, personIds, attempt } = payload;
  let pendingPersonIds = personIds;
  let pushedPersonCount = 0;

  try {
    const alloApiService = await new AlloWebhookRegistrationService(
      connectedAccountId,
    ).getAlloApiServiceOrThrow();
    const people = await readPeopleOrThrow(personIds);

    if (!isNonEmptyArray(people)) {
      return { success: true, pushedPersonCount: 0 };
    }

    const pushServices = {
      personPushService: new AlloPersonPushService(alloApiService),
      companyPushService: new AlloCompanyPushService(alloApiService),
      twentyLinkTarget:
        await findTwentyLinkTargetUnlessRefusedOrThrow(alloApiService),
    };

    pendingPersonIds = people.map(({ id }) => id);

    for (const person of people) {
      if (await pushPersonUnlessRefusedOrThrow({ ...pushServices, person })) {
        pushedPersonCount += 1;
      }

      pendingPersonIds = pendingPersonIds.slice(1);
    }

    console.log(
      `[allo] Sent ${pushedPersonCount} of ${people.length} people to Allo connection ${connectedAccountId}`,
    );

    return { success: true, pushedPersonCount };
  } catch (error) {
    const message = `[allo] Could not push people to Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`;

    // A key made before contacts were pushed lacks the CRM scopes, and retrying won't add them
    if (isAlloKeyRejectedError(error)) {
      console.error(message);

      return { success: false, error: message };
    }

    if (attempt >= ALLO_PUSH_MAX_ATTEMPTS) {
      throw new RetryableLogicFunctionError(message);
    }

    await enqueueAlloPushPeopleJobsOrThrow({
      chainId,
      connectedAccountId,
      personIds: pendingPersonIds,
      attempt: attempt + 1,
      delayMilliseconds: getAlloPushRetryDelayMilliseconds(attempt),
    });

    console.warn(
      `${message}. Sent ${pushedPersonCount} people, attempt ${attempt + 1} of ${ALLO_PUSH_MAX_ATTEMPTS} is scheduled for the remaining ${pendingPersonIds.length}`,
    );

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
