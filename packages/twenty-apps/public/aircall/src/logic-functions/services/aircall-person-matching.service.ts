import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;

type PersonNode = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  companyId?: string | null;
  phones?: PersonPhones | null;
};

type PersonPhoneFilter = {
  phones:
    | { primaryPhoneNumber: { in: string[] } }
    | { additionalPhones: { like: string } };
};

export class AircallPersonMatchingService {
  private readonly coreApiClient = new CoreApiClient();

  async findPersonByPhoneOrThrow(
    phoneNumber: string | null,
  ): Promise<MatchedPerson | null> {
    const digits = getPhoneDigits(phoneNumber);

    if (!isNonEmptyString(digits)) {
      return null;
    }

    // Twenty stores the calling code apart from the number, and its length is unknown here
    const storedNumberCandidates = Array.from(
      { length: CALLING_CODE_MAX_DIGITS + 1 },
      (_, callingCodeLength) => digits.slice(callingCodeLength),
    ).filter(isNonEmptyString);

    // Additional phones can only be searched as text, which is slow, so they come second
    const person =
      (await this.findFirstPersonOrThrow({
        digits,
        filters: [
          { phones: { primaryPhoneNumber: { in: storedNumberCandidates } } },
        ],
      })) ??
      (await this.findFirstPersonOrThrow({
        digits,
        filters: storedNumberCandidates.map((storedNumber) => ({
          phones: { additionalPhones: { like: `%"${storedNumber}"%` } },
        })),
      }));

    if (!isDefined(person)) {
      return null;
    }

    return {
      id: person.id,
      name: buildFullName([
        person.name?.firstName ?? null,
        person.name?.lastName ?? null,
      ]),
      companyId: person.companyId ?? null,
    };
  }

  private async findFirstPersonOrThrow({
    digits,
    filters,
  }: {
    digits: string;
    filters: PersonPhoneFilter[];
  }): Promise<PersonNode | undefined> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: { filter: { or: filters }, first: PEOPLE_PER_PAGE },
        edges: {
          node: {
            id: true,
            name: { firstName: true, lastName: true },
            companyId: true,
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
      throw new AircallCallSyncError({
        message: 'People query returned no connection',
      });
    }

    return people.edges
      .map(({ node }: { node: PersonNode }) => node)
      .find(({ phones }: Pick<PersonNode, 'phones'>) =>
        getPersonPhoneDigits(phones).includes(digits),
      );
  }
}
