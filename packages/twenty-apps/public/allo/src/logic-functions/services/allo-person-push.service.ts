import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';

import {
  type AlloApiService,
  type AlloPerson,
} from 'src/logic-functions/services/allo-api.service';
import { findAlloIdsSavedOnOtherRecordsOrThrow } from 'src/logic-functions/utils/find-allo-ids-saved-on-other-records-or-throw.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloNumberAlreadyAssignedError } from 'src/logic-functions/utils/is-allo-number-already-assigned-error.util';

export type AlloPersonPushOutcome = 'created' | 'adopted' | 'updated';

type AlloPersonPush = {
  personId: string;
  alloContactId: string | null;
  person: AlloPerson;
};

// By filter, so a person destroyed meanwhile is skipped rather than recreated or failing the job
const saveAlloContactIdOrThrow = ({
  personId,
  alloContactId,
}: {
  personId: string;
  alloContactId: string;
}) =>
  new CoreApiClient({ runAs: 'application' }).mutation({
    updatePeople: {
      __args: { filter: { id: { eq: personId } }, data: { alloContactId } },
      id: true,
    },
  });

const isAlloContactSavedForAnotherPersonOrThrow = async ({
  personId,
  alloContactId,
}: {
  personId: string;
  alloContactId: string;
}): Promise<boolean> =>
  (
    await findAlloIdsSavedOnOtherRecordsOrThrow({
      target: 'person',
      recordIds: [personId],
      alloIds: [alloContactId],
    })
  ).has(alloContactId);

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

    const { alloContactId: newAlloContactId, outcome } =
      await this.createOrAdoptAlloContactOrThrow({ personId, person });

    // Saved at once, so a job killed by its timeout loses at most the contact it was making
    await saveAlloContactIdOrThrow({
      personId,
      alloContactId: newAlloContactId,
    });

    return outcome;
  }

  // A contact saved by hand in Allo is taken over, but never one another Twenty person was pushed to
  private async createOrAdoptAlloContactOrThrow({
    personId,
    person,
  }: Pick<AlloPersonPush, 'personId' | 'person'>): Promise<{
    alloContactId: string;
    outcome: AlloPersonPushOutcome;
  }> {
    try {
      return {
        alloContactId: await this.alloApiService.createPersonOrThrow({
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
      const alloContactId =
        await this.alloApiService.findPersonIdByPhoneNumberOrThrow(phoneNumber);

      if (
        !isNonEmptyString(alloContactId) ||
        (await isAlloContactSavedForAnotherPersonOrThrow({
          personId,
          alloContactId,
        }))
      ) {
        continue;
      }

      await this.alloApiService.updatePersonOrThrow({
        personId: alloContactId,
        person,
      });

      return { alloContactId, outcome: 'adopted' };
    }

    return {
      alloContactId: await this.alloApiService.createPersonOrThrow({
        person,
        shouldAllowDuplicateNumber: true,
      }),
      outcome: 'created',
    };
  }
}
