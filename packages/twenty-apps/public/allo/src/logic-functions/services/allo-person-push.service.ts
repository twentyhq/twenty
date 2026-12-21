import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloApiService,
  type AlloPerson,
} from 'src/logic-functions/services/allo-api.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloNumberAlreadyAssignedError } from 'src/logic-functions/utils/is-allo-number-already-assigned-error.util';
import { findAlloIdsSavedOnOtherRecordsOrThrow } from 'src/logic-functions/utils/find-allo-ids-saved-on-other-records-or-throw.util';

export type AlloPersonPushOutcome = 'created' | 'adopted' | 'updated';

type AlloPersonPush = {
  personId: string;
  alloContactId: string | null;
  person: AlloPerson;
};

// One upsert instead of one update per person. Upsert creates a destroyed person and restores
// a trashed one, so it only gets the people still live right before it.
const saveAlloContactIdsOfLivePeopleOrThrow = async (
  alloContactIdByPersonId: Map<string, string>,
): Promise<void> => {
  const personIds = [...alloContactIdByPersonId.keys()];
  const client = new CoreApiClient();
  const { people } = await client.query({
    people: {
      __args: { filter: { id: { in: personIds } }, first: personIds.length },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(people)) {
    throw new AlloSyncError({ message: 'People query returned no connection' });
  }

  const livePeople = people.edges.map(
    ({ node: { id } }: { node: { id: string } }) => ({
      id,
      alloContactId: alloContactIdByPersonId.get(id),
    }),
  );

  if (isNonEmptyArray(livePeople)) {
    await client.mutation({
      createPeople: { __args: { data: livePeople, upsert: true }, id: true },
    });
  }
};

export class AlloPersonPushService {
  // Saved once per job: the app's Twenty request budget is shared by every workspace
  private readonly unsavedAlloContactIdByPersonId: Map<string, string>;

  private readonly alloApiService: AlloApiService;

  constructor({
    alloApiService,
    unsavedAlloContactIdByPersonId = {},
  }: {
    alloApiService: AlloApiService;
    unsavedAlloContactIdByPersonId?: Record<string, string>;
  }) {
    this.alloApiService = alloApiService;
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

  // Another job saved such a contact first; this person gets its own contact on its next push
  async forgetAlloContactIdsTakenMeanwhileOrThrow(): Promise<void> {
    const alloContactIdsTakenMeanwhile =
      await findAlloIdsSavedOnOtherRecordsOrThrow({
        target: 'person',
        recordIds: [...this.unsavedAlloContactIdByPersonId.keys()],
        alloIds: [...this.unsavedAlloContactIdByPersonId.values()],
      });

    for (const [personId, alloContactId] of this
      .unsavedAlloContactIdByPersonId) {
      if (alloContactIdsTakenMeanwhile.has(alloContactId)) {
        console.warn(
          `[allo] Allo contact ${alloContactId} was saved on another person meanwhile, so person ${personId} keeps none`,
        );
        this.unsavedAlloContactIdByPersonId.delete(personId);
      }
    }
  }

  async saveAlloContactIdsOrThrow(): Promise<void> {
    await this.forgetAlloContactIdsTakenMeanwhileOrThrow();

    if (this.unsavedAlloContactIdByPersonId.size > 0) {
      await saveAlloContactIdsOfLivePeopleOrThrow(
        this.unsavedAlloContactIdByPersonId,
      );
    }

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

    if (isTakenInThisJob) {
      return true;
    }

    const alloContactIdsTaken = await findAlloIdsSavedOnOtherRecordsOrThrow({
      target: 'person',
      recordIds: [personId],
      alloIds: [alloContactId],
    });

    return alloContactIdsTaken.has(alloContactId);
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
