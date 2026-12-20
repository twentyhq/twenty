import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import {
  type AlloApiService,
  type AlloPerson,
} from 'src/logic-functions/services/allo-api.service';
import { getAlloPersonIdKey } from 'src/logic-functions/utils/get-allo-person-id-key.util';
import { getAlloPersonOwnerKey } from 'src/logic-functions/utils/get-allo-person-owner-key.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloNumberAlreadyAssignedError } from 'src/logic-functions/utils/is-allo-number-already-assigned-error.util';

export type AlloPersonPushOutcome = 'created' | 'adopted' | 'updated';

type AlloPersonPush = { personId: string; person: AlloPerson };

export class AlloPersonPushService {
  constructor(
    private readonly connection: {
      connectedAccountId: string;
      alloApiService: AlloApiService;
    },
  ) {}

  async pushPersonOrThrow({
    personId,
    person,
  }: AlloPersonPush): Promise<AlloPersonPushOutcome> {
    const { connectedAccountId, alloApiService } = this.connection;
    const idKey = getAlloPersonIdKey({ connectedAccountId, personId });
    const storedAlloPersonId: unknown = await kv.get(idKey);

    if (isNonEmptyString(storedAlloPersonId)) {
      try {
        await alloApiService.updatePersonOrThrow({
          personId: storedAlloPersonId,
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

    await kv.set(
      getAlloPersonOwnerKey({ connectedAccountId, alloPersonId }),
      personId,
    );
    await kv.set(idKey, alloPersonId);

    return outcome;
  }

  // A contact saved by hand in Allo is taken over, but never one another Twenty person was pushed to
  private async createOrAdoptPersonOrThrow({
    personId,
    person,
  }: AlloPersonPush): Promise<{
    alloPersonId: string;
    outcome: AlloPersonPushOutcome;
  }> {
    const { connectedAccountId, alloApiService } = this.connection;

    try {
      return {
        alloPersonId: await alloApiService.createPersonOrThrow({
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
        await alloApiService.findPersonIdByPhoneNumberOrThrow(phoneNumber);

      if (!isNonEmptyString(alloPersonId)) {
        continue;
      }

      const ownerId: unknown = await kv.get(
        getAlloPersonOwnerKey({ connectedAccountId, alloPersonId }),
      );

      if (isNonEmptyString(ownerId) && ownerId !== personId) {
        continue;
      }

      await alloApiService.updatePersonOrThrow({
        personId: alloPersonId,
        person,
      });

      return { alloPersonId, outcome: 'adopted' };
    }

    return {
      alloPersonId: await alloApiService.createPersonOrThrow({
        person,
        shouldAllowDuplicateNumber: true,
      }),
      outcome: 'created',
    };
  }
}
