import { isNonEmptyArray } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallPersonMatchingService } from 'src/logic-functions/services/aircall-person-matching.service';
import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildPhoneHandle } from 'src/logic-functions/utils/build-phone-handle.util';
import { escapeLikePattern } from 'src/logic-functions/utils/escape-like-pattern.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';
import { toMatchedPerson } from 'src/logic-functions/utils/to-matched-person.util';

const PERSON_WITHOUT_PHONE_FILTER = {
  and: [
    {
      or: [
        { phones: { primaryPhoneNumber: { is: 'NULL' as const } } },
        { phones: { primaryPhoneNumber: { eq: '' } } },
      ],
    },
    {
      or: [
        { phones: { additionalPhones: { is: 'NULL' as const } } },
        { phones: { additionalPhones: { like: '[]' } } },
      ],
    },
  ],
};

export class AircallNamesakeMatchingService {
  private readonly coreApiClient = new CoreApiClient();
  private readonly personMatchingService = new AircallPersonMatchingService();

  async addNumberToNamesakeOrThrow({
    externalNumber,
    externalFirstName,
    externalLastName,
  }: Pick<
    AircallCall,
    'externalNumber' | 'externalFirstName' | 'externalLastName'
  >): Promise<MatchedPerson | null> {
    const phoneHandle = buildPhoneHandle(externalNumber);

    if (
      !isDefined(phoneHandle) ||
      !isDefined(externalFirstName) ||
      !isDefined(externalLastName)
    ) {
      return null;
    }

    const namesake = await this.findOnlyNamesakeWithoutPhoneOrThrow({
      firstName: externalFirstName,
      lastName: externalLastName,
    });

    // Another event for the call may have just given the namesake this number
    if (!isDefined(namesake)) {
      return this.personMatchingService.findPersonByPhoneOrThrow(
        externalNumber,
      );
    }

    const canLinkNamesake = await this.addNumberOrWarn({
      personId: namesake.id,
      phoneHandle,
    });

    if (canLinkNamesake) {
      return namesake;
    }

    const person =
      await this.personMatchingService.findPersonByPhoneOrThrow(externalNumber);

    // The namesake may have just got another number, and a retry then no longer finds them by name
    if (!isDefined(person)) {
      throw new AircallCallSyncError({
        message: `Person ${namesake.id} changed while the caller's number was being added`,
      });
    }

    return person;
  }

  private async addNumberOrWarn({
    personId,
    phoneHandle,
  }: {
    personId: string;
    phoneHandle: string;
  }): Promise<boolean> {
    try {
      const { updatePeople } = await this.coreApiClient.mutation({
        updatePeople: {
          __args: {
            filter: {
              and: [{ id: { eq: personId } }, PERSON_WITHOUT_PHONE_FILTER],
            },
            data: { phones: { primaryPhoneNumber: phoneHandle } },
          },
          id: true,
        },
      });

      return isNonEmptyArray(updatePeople);
    } catch (error) {
      console.warn(
        `[aircall] Could not add the caller's number to person ${personId}: ${toErrorMessage(error)}`,
      );

      // The number may still have been saved, so creating someone else could make a duplicate
      return true;
    }
  }

  private async findOnlyNamesakeWithoutPhoneOrThrow({
    firstName,
    lastName,
  }: {
    firstName: string;
    lastName: string;
  }): Promise<MatchedPerson | null> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: {
          filter: {
            and: [
              {
                name: {
                  firstName: { ilike: escapeLikePattern(firstName) },
                  lastName: { ilike: escapeLikePattern(lastName) },
                },
              },
              PERSON_WITHOUT_PHONE_FILTER,
            ],
          },
          first: 2,
        },
        edges: {
          node: {
            id: true,
            name: { firstName: true, lastName: true },
            companyId: true,
          },
        },
      },
    });

    if (!isDefined(people)) {
      throw new AircallCallSyncError({
        message: 'People query returned no connection',
      });
    }

    return people.edges.length === 1
      ? toMatchedPerson(people.edges[0].node)
      : null;
  }
}
