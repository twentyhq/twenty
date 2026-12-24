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

    if (!isDefined(namesake)) {
      return null;
    }

    try {
      const { updatePeople } = await this.coreApiClient.mutation({
        updatePeople: {
          __args: {
            filter: {
              and: [{ id: { eq: namesake.id } }, PERSON_WITHOUT_PHONE_FILTER],
            },
            data: { phones: { primaryPhoneNumber: phoneHandle } },
          },
          id: true,
        },
      });

      if (isNonEmptyArray(updatePeople)) {
        return namesake;
      }
    } catch (error) {
      console.warn(
        `[aircall] Could not add the caller's number to person ${namesake.id}: ${toErrorMessage(error)}`,
      );
    }

    // Another event for the call, or an update whose response was lost, may have saved the number
    return this.personMatchingService.findPersonByPhoneOrThrow(externalNumber);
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
