import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';
import { type AircallCall } from 'src/logic-functions/types/aircall-call.type';
import { type MatchedPerson } from 'src/logic-functions/types/matched-person.type';
import { buildFullName } from 'src/logic-functions/utils/build-full-name.util';
import { buildPhoneHandle } from 'src/logic-functions/utils/build-phone-handle.util';
import { buildRecordsWithDeletedFilter } from 'src/logic-functions/utils/build-records-with-deleted-filter.util';
import { computeAircallRecordId } from 'src/logic-functions/utils/compute-aircall-record-id.util';
import {
  getPersonPhoneDigits,
  type PersonPhones,
} from 'src/logic-functions/utils/get-person-phone-digits.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;

type PersonNode = {
  id: string;
  deletedAt?: string | null;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  companyId?: string | null;
  phones?: PersonPhones | null;
};

type PersonPhoneFilter = {
  phones:
    | { primaryPhoneNumber: { in: string[] } }
    | { additionalPhones: { like: string } };
};

const PERSON_NODE_SELECTION = {
  id: true,
  deletedAt: true,
  name: { firstName: true, lastName: true },
  companyId: true,
  phones: {
    primaryPhoneNumber: true,
    primaryPhoneCallingCode: true,
    additionalPhones: { number: true, callingCode: true },
  },
};

const toMatchedPerson = ({
  id,
  name,
  companyId,
}: Pick<PersonNode, 'id' | 'name' | 'companyId'>): MatchedPerson => ({
  id,
  name: buildFullName([name?.firstName ?? null, name?.lastName ?? null]),
  companyId: companyId ?? null,
});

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

    return isDefined(person) ? toMatchedPerson(person) : null;
  }

  // The call matters more than its new person, so a number that Twenty refuses only leaves a warning
  async createPersonOrWarn({
    externalNumber,
    externalFirstName,
    externalLastName,
  }: Pick<
    AircallCall,
    'externalNumber' | 'externalFirstName' | 'externalLastName'
  >): Promise<MatchedPerson | null> {
    const phoneHandle = buildPhoneHandle(externalNumber);

    if (!isDefined(phoneHandle)) {
      return null;
    }

    // One id per number, so two events at the same moment cannot create two people
    const id = computeAircallRecordId(`person:${phoneHandle}`);
    const firstName = externalFirstName ?? '';
    const lastName = externalLastName ?? '';

    try {
      await this.coreApiClient.mutation({
        createPerson: {
          __args: {
            data: {
              id,
              name: { firstName, lastName },
              phones: { primaryPhoneNumber: phoneHandle },
            },
          },
          id: true,
        },
      });

      return toMatchedPerson({ id, name: { firstName, lastName } });
    } catch (error) {
      const person = await this.findPersonWithDeletedOrThrow(id);

      const isCreatedByAnotherEvent =
        isDefined(person) &&
        !isDefined(person.deletedAt) &&
        getPersonPhoneDigits(person.phones).includes(
          getPhoneDigits(phoneHandle),
        );

      if (!isCreatedByAnotherEvent) {
        const reason = isDefined(person)
          ? 'the person added for this number was deleted or has another number now'
          : toErrorMessage(error);

        console.warn(
          `[aircall] Could not create a person for an Aircall call: ${reason}`,
        );

        return null;
      }

      return toMatchedPerson(person);
    }
  }

  private async findPersonWithDeletedOrThrow(
    id: string,
  ): Promise<PersonNode | undefined> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: { filter: buildRecordsWithDeletedFilter([{ id }]), first: 1 },
        edges: { node: PERSON_NODE_SELECTION },
      },
    });

    if (!isDefined(people)) {
      throw new AircallCallSyncError({
        message: 'People query returned no connection',
      });
    }

    return people.edges[0]?.node;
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
        edges: { node: PERSON_NODE_SELECTION },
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
