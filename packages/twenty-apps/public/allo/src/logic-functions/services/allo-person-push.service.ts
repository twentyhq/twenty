import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloApiService,
  type AlloPerson,
} from 'src/logic-functions/services/allo-api.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloNumberAlreadyAssignedError } from 'src/logic-functions/utils/is-allo-number-already-assigned-error.util';

export type AlloPersonPushOutcome = 'created' | 'adopted' | 'updated';

type AlloPersonPush = {
  personId: string;
  alloContactId: string | null;
  person: AlloPerson;
};

const isAlloContactSavedForAnotherPersonOrThrow = async ({
  personId,
  alloPersonId,
}: {
  personId: string;
  alloPersonId: string;
}): Promise<boolean> => {
  const { people } = await new CoreApiClient().query({
    people: {
      __args: {
        filter: { alloContactId: { eq: alloPersonId }, id: { neq: personId } },
        first: 1,
      },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(people)) {
    throw new AlloSyncError({ message: 'People query returned no connection' });
  }

  return people.edges.length > 0;
};

export class AlloPersonPushService {
  constructor(private readonly alloApiService: AlloApiService) {}

  async pushPersonOrThrow({
    personId,
    alloContactId,
    person,
  }: AlloPersonPush): Promise<AlloPersonPushOutcome> {
    if (isNonEmptyString(alloContactId)) {
      try {
        await this.alloApiService.updatePersonOrThrow({
          personId: alloContactId,
          person,
        });

        return 'updated';
      } catch (error) {
        if (!isAlloNotFoundError(error)) {
          throw error;
        }
      }
    }

    const { alloPersonId, outcome } = await this.createOrAdoptPersonOrThrow({
      personId,
      person,
    });

    await new CoreApiClient().mutation({
      updatePerson: {
        __args: { id: personId, data: { alloContactId: alloPersonId } },
        id: true,
      },
    });

    return outcome;
  }

  // A contact saved by hand in Allo is taken over, but never one another Twenty person was pushed to
  private async createOrAdoptPersonOrThrow({
    personId,
    person,
  }: Pick<AlloPersonPush, 'personId' | 'person'>): Promise<{
    alloPersonId: string;
    outcome: AlloPersonPushOutcome;
  }> {
    try {
      return {
        alloPersonId: await this.alloApiService.createPersonOrThrow({
          person,
          shouldAllowDuplicateNumber: false,
        }),
        outcome: 'created',
      };
    } catch (error) {
      if (!isAlloNumberAlreadyAssignedError(error)) {
        throw error;
      }
    }

    for (const phoneNumber of person.phoneNumbers) {
      const alloPersonId =
        await this.alloApiService.findPersonIdByPhoneNumberOrThrow(phoneNumber);

      if (
        !isNonEmptyString(alloPersonId) ||
        (await isAlloContactSavedForAnotherPersonOrThrow({
          personId,
          alloPersonId,
        }))
      ) {
        continue;
      }

      await this.alloApiService.updatePersonOrThrow({
        personId: alloPersonId,
        person,
      });

      return { alloPersonId, outcome: 'adopted' };
    }

    return {
      alloPersonId: await this.alloApiService.createPersonOrThrow({
        person,
        shouldAllowDuplicateNumber: true,
      }),
      outcome: 'created',
    };
  }
}
