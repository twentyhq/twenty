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
import { saveAlloIdsOrThrow } from 'src/logic-functions/utils/save-allo-ids-or-throw.util';

export type AlloPersonPushOutcome = 'created' | 'adopted' | 'updated';

type AlloPersonPush = {
  personId: string;
  alloContactId: string | null;
  person: AlloPerson;
};

// Trashed people keep their contact, so restoring one doesn't leave two people on it
const isAlloContactSavedForAnotherPersonOrThrow = async ({
  personId,
  alloContactId,
}: {
  personId: string;
  alloContactId: string;
}): Promise<boolean> => {
  const { people } = await new CoreApiClient().query({
    people: {
      __args: {
        filter: {
          alloContactId: { eq: alloContactId },
          id: { neq: personId },
          or: [
            { deletedAt: { is: 'NULL' } },
            { deletedAt: { is: 'NOT_NULL' } },
          ],
        },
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
  // Saved once per job: the app's Twenty request budget is shared by every workspace
  private readonly unsavedAlloContactIdByPersonId: Map<string, string>;

  constructor(
    private readonly alloApiService: AlloApiService,
    unsavedAlloContactIdByPersonId: Record<string, string> = {},
  ) {
    this.unsavedAlloContactIdByPersonId = new Map(
      Object.entries(unsavedAlloContactIdByPersonId),
    );
  }

  getUnsavedAlloContactIds(): Record<string, string> {
    return Object.fromEntries(this.unsavedAlloContactIdByPersonId);
  }

  async pushPersonOrThrow({
    personId,
    alloContactId,
    person,
  }: AlloPersonPush): Promise<AlloPersonPushOutcome> {
    const knownAlloContactId =
      this.unsavedAlloContactIdByPersonId.get(personId) ?? alloContactId;

    if (isNonEmptyString(knownAlloContactId)) {
      try {
        await this.alloApiService.updatePersonOrThrow({
          personId: knownAlloContactId,
          person,
        });

        return 'updated';
      } catch (error) {
        if (!isAlloNotFoundError(error)) {
          throw error;
        }

        this.unsavedAlloContactIdByPersonId.delete(personId);
      }
    }

    const { alloContactId: newAlloContactId, outcome } =
      await this.createOrAdoptAlloContactOrThrow({ personId, person });

    this.unsavedAlloContactIdByPersonId.set(personId, newAlloContactId);

    return outcome;
  }

  async saveAlloContactIdsOrThrow(): Promise<void> {
    await saveAlloIdsOrThrow({
      target: 'person',
      alloIdByRecordId: this.unsavedAlloContactIdByPersonId,
    });
    this.unsavedAlloContactIdByPersonId.clear();
  }

  private async isAlloContactTakenOrThrow({
    personId,
    alloContactId,
  }: {
    personId: string;
    alloContactId: string;
  }): Promise<boolean> {
    const isTakenInThisJob = [...this.unsavedAlloContactIdByPersonId].some(
      ([otherPersonId, otherAlloContactId]) =>
        otherPersonId !== personId && otherAlloContactId === alloContactId,
    );

    return (
      isTakenInThisJob ||
      (await isAlloContactSavedForAnotherPersonOrThrow({
        personId,
        alloContactId,
      }))
    );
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
        (await this.isAlloContactTakenOrThrow({ personId, alloContactId }))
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
