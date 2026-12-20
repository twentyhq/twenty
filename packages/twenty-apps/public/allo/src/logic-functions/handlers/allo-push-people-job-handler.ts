import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_PUSH_PEOPLE_MAX_ATTEMPTS,
  ALLO_PUSH_PEOPLE_PER_JOB,
  ALLO_PUSH_PEOPLE_RETRY_DELAY_MILLISECONDS,
} from 'src/constants/allo-push-people.constant';
import { type AlloPerson } from 'src/logic-functions/services/allo-api.service';
import { AlloCompanyPushService } from 'src/logic-functions/services/allo-company-push.service';
import { AlloPersonPushService } from 'src/logic-functions/services/allo-person-push.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  buildAlloCompany,
  type PushableCompany,
} from 'src/logic-functions/utils/build-allo-company.util';
import {
  buildAlloPerson,
  type PushablePersonRecord,
} from 'src/logic-functions/utils/build-allo-person.util';
import {
  type AlloPushPeopleJobPayload,
  enqueueAlloPushPeopleJobsOrThrow,
} from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import { isAlloKeyRejectedError } from 'src/logic-functions/utils/is-allo-key-rejected-error.util';
import { isPermanentAlloError } from 'src/logic-functions/utils/is-permanent-allo-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type PersonWithCompany = PushablePersonRecord & {
  company?: (PushableCompany & { id: string }) | null;
};

type AlloPushPeopleJobResult =
  | { success: true; pushedPersonCount: number }
  | { success: false; error: string; nextAttempt?: number };

const readPeopleOrThrow = async (
  personIds: string[],
): Promise<PersonWithCompany[]> => {
  const { people } = await new CoreApiClient().query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: {
        node: {
          id: true,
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

type PushServices = {
  personPushService: AlloPersonPushService;
  companyPushService: AlloCompanyPushService;
};

const isRecordRefusedError = (error: unknown): boolean =>
  isPermanentAlloError(error) && !isAlloKeyRejectedError(error);

const findAlloCompanyIdUnlessRefusedOrThrow = async ({
  companyPushService,
  company,
}: Pick<PushServices, 'companyPushService'> &
  Pick<PersonWithCompany, 'company'>): Promise<string | null> => {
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
      company: alloCompany,
    });
  } catch (error) {
    if (!isRecordRefusedError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused company ${company.id}: ${toErrorMessage(error)}`,
    );

    return null;
  }
};

const pushPersonWithCompanyOrThrow = async ({
  personPushService,
  companyPushService,
  person,
  alloPerson,
}: PushServices & {
  person: PersonWithCompany;
  alloPerson: AlloPerson;
}): Promise<void> => {
  const { company } = person;
  const companyId = await findAlloCompanyIdUnlessRefusedOrThrow({
    companyPushService,
    company,
  });

  try {
    await personPushService.pushPersonOrThrow({
      personId: person.id,
      person: { ...alloPerson, companyId },
    });
  } catch (error) {
    if (
      !isDefined(company) ||
      !isDefined(companyId) ||
      !isRecordRefusedError(error)
    ) {
      throw error;
    }

    // The company may have been deleted in Allo, so it is looked up again on the next push
    await companyPushService.forgetAlloCompanyOrThrow(company.id);
    await personPushService.pushPersonOrThrow({
      personId: person.id,
      person: { ...alloPerson, companyId: null },
    });
  }
};

const pushPersonUnlessRefusedOrThrow = async ({
  person,
  ...pushServices
}: PushServices & { person: PersonWithCompany }): Promise<boolean> => {
  const alloPerson = buildAlloPerson(person);

  if (!isDefined(alloPerson)) {
    return false;
  }

  try {
    await pushPersonWithCompanyOrThrow({ ...pushServices, person, alloPerson });

    return true;
  } catch (error) {
    if (!isRecordRefusedError(error)) {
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
  payload.personIds.length <= ALLO_PUSH_PEOPLE_PER_JOB &&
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

  const { chainId, connectedAccountId, personIds, attempt } = payload;
  let pendingPersonIds = personIds;
  let pushedPersonCount = 0;

  try {
    const connection = {
      connectedAccountId,
      alloApiService: await new AlloWebhookRegistrationService(
        connectedAccountId,
      ).getAlloApiServiceOrThrow(),
    };
    const pushServices = {
      personPushService: new AlloPersonPushService(connection),
      companyPushService: new AlloCompanyPushService(connection),
    };
    const people = await readPeopleOrThrow(personIds);

    pendingPersonIds = people.map(({ id }) => id);

    for (const person of people) {
      if (await pushPersonUnlessRefusedOrThrow({ ...pushServices, person })) {
        pushedPersonCount += 1;
      }

      pendingPersonIds = pendingPersonIds.slice(1);
    }

    return { success: true, pushedPersonCount };
  } catch (error) {
    const message = `[allo] Could not push people to Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`;

    // A key made before contacts were pushed lacks the CRM scopes, and retrying won't add them
    if (isAlloKeyRejectedError(error)) {
      console.error(message);

      return { success: false, error: message };
    }

    if (attempt >= ALLO_PUSH_PEOPLE_MAX_ATTEMPTS) {
      throw new RetryableLogicFunctionError(message);
    }

    await enqueueAlloPushPeopleJobsOrThrow({
      chainId,
      connectedAccountId,
      personIds: pendingPersonIds,
      attempt: attempt + 1,
      delayMilliseconds: Math.floor(
        ALLO_PUSH_PEOPLE_RETRY_DELAY_MILLISECONDS *
          2 ** (attempt - 1) *
          (1 + Math.random()),
      ),
    });

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
