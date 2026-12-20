import { isNonEmptyArray, isNonEmptyString, isNumber } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import {
  ALLO_PUSH_PEOPLE_MAX_ATTEMPTS,
  ALLO_PUSH_PEOPLE_PER_JOB,
  ALLO_PUSH_PEOPLE_RETRY_DELAY_MILLISECONDS,
} from 'src/constants/allo-push-people.constant';
import { AlloPersonPushService } from 'src/logic-functions/services/allo-person-push.service';
import { AlloWebhookRegistrationService } from 'src/logic-functions/services/allo-webhook-registration.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import {
  buildAlloPerson,
  type PushablePersonRecord,
} from 'src/logic-functions/utils/build-allo-person.util';
import { enqueueAlloPushPeopleJobsOrThrow } from 'src/logic-functions/utils/enqueue-allo-push-people-jobs-or-throw.util';
import { isPermanentAlloError } from 'src/logic-functions/utils/is-permanent-allo-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloPushPeopleJobResult =
  | { success: true; pushedPersonCount: number }
  | { success: false; error: string; nextAttempt?: number };

const readPeopleOrThrow = async (
  personIds: string[],
): Promise<PushablePersonRecord[]> => {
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
        },
      },
    },
  });

  if (!isDefined(people)) {
    throw new AlloSyncError({ message: 'People query returned no connection' });
  }

  return people.edges.map((edge: { node: PushablePersonRecord }) => edge.node);
};

const pushPersonUnlessRefusedOrThrow = async ({
  pushService,
  person,
}: {
  pushService: AlloPersonPushService;
  person: PushablePersonRecord;
}): Promise<boolean> => {
  const alloPerson = buildAlloPerson(person);

  if (!isDefined(alloPerson)) {
    return false;
  }

  try {
    await pushService.pushPersonOrThrow({
      personId: person.id,
      person: alloPerson,
    });

    return true;
  } catch (error) {
    if (!isPermanentAlloError(error)) {
      throw error;
    }

    console.error(
      `[allo] Allo refused person ${person.id}: ${toErrorMessage(error)}`,
    );

    return false;
  }
};

export const alloPushPeopleJobHandler = async ({
  chainId,
  connectedAccountId,
  personIds,
  attempt,
}: {
  chainId?: unknown;
  connectedAccountId?: unknown;
  personIds?: unknown;
  attempt?: unknown;
}): Promise<AlloPushPeopleJobResult> => {
  if (
    !isNonEmptyString(chainId) ||
    !isNonEmptyString(connectedAccountId) ||
    !isNonEmptyArray(personIds) ||
    personIds.length > ALLO_PUSH_PEOPLE_PER_JOB ||
    !personIds.every(isNonEmptyString) ||
    !isNumber(attempt) ||
    !Number.isInteger(attempt) ||
    attempt < 1
  ) {
    return { success: false, error: 'Invalid Allo people push job' };
  }

  let pendingPersonIds = personIds;
  let pushedPersonCount = 0;

  try {
    const pushService = new AlloPersonPushService({
      connectedAccountId,
      alloApiService: await new AlloWebhookRegistrationService(
        connectedAccountId,
      ).getAlloApiServiceOrThrow(),
    });
    const people = await readPeopleOrThrow(personIds);

    pendingPersonIds = people.map(({ id }) => id);

    for (const person of people) {
      if (await pushPersonUnlessRefusedOrThrow({ pushService, person })) {
        pushedPersonCount += 1;
      }

      pendingPersonIds = pendingPersonIds.slice(1);
    }

    return { success: true, pushedPersonCount };
  } catch (error) {
    const message = `[allo] Could not push people to Allo connection ${connectedAccountId}: ${toErrorMessage(error)}`;

    if (attempt >= ALLO_PUSH_PEOPLE_MAX_ATTEMPTS) {
      throw new RetryableLogicFunctionError(message);
    }

    await enqueueAlloPushPeopleJobsOrThrow({
      chainId,
      connectedAccountId,
      personIds: pendingPersonIds,
      attempt: attempt + 1,
      delayMilliseconds: Math.floor(
        ALLO_PUSH_PEOPLE_RETRY_DELAY_MILLISECONDS * (1 + Math.random()),
      ),
    });

    return { success: false, error: message, nextAttempt: attempt + 1 };
  }
};
