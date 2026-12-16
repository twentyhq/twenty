import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { computeAlloRecordId } from 'src/logic-functions/utils/compute-allo-record-id.util';
import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;
// The route answers inside Allo's 20 s, and each page is an unindexed scan
const PEOPLE_PAGES_MAX = 2;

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

type PersonName = { firstName: string; lastName: string };

type MatchedPerson = { id: string; name: string | null };

type PersonNode = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  phones?: {
    primaryPhoneNumber?: string | null;
    primaryPhoneCallingCode?: string | null;
    additionalPhones?: Array<{
      number?: string | null;
      callingCode?: string | null;
    }> | null;
  } | null;
};

const hasPhone = ({
  person,
  digits,
}: {
  person: Pick<PersonNode, 'phones'>;
  digits: string;
}): boolean =>
  [
    {
      callingCode: person.phones?.primaryPhoneCallingCode,
      number: person.phones?.primaryPhoneNumber,
    },
    ...(person.phones?.additionalPhones ?? []),
  ].some(
    ({ callingCode, number }) =>
      getPhoneDigits(callingCode) + getPhoneDigits(number) === digits,
  );

const PERSON_NODE_SELECTION = {
  id: true,
  name: { firstName: true, lastName: true },
  phones: {
    primaryPhoneNumber: true,
    primaryPhoneCallingCode: true,
    additionalPhones: { number: true, callingCode: true },
  },
};

const toMatchedPerson = ({
  id,
  name,
}: Pick<PersonNode, 'id' | 'name'>): MatchedPerson => {
  const fullName = [name?.firstName, name?.lastName]
    .filter(isNonEmptyString)
    .join(' ')
    .trim();

  return { id, name: isNonEmptyString(fullName) ? fullName : null };
};

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&');

// Allo shows the number of callers without a name, which is not a name to save
const splitCallerName = (name: string | null): PersonName | undefined => {
  if (!isNonEmptyString(name) || !/\p{L}/u.test(name)) {
    return undefined;
  }

  const [firstName = '', ...lastNameParts] = name.trim().split(/\s+/);

  return { firstName, lastName: lastNameParts.join(' ') };
};

export class AlloPersonMatchingService {
  private readonly coreApiClient = new CoreApiClient();

  async findOrCreatePersonOrThrow({
    phoneNumber,
    name,
    isNameMatchingEnabled,
    canCreatePerson,
  }: {
    phoneNumber: string | null;
    name: string | null;
    isNameMatchingEnabled: boolean;
    canCreatePerson: boolean;
  }): Promise<MatchedPerson | null> {
    const digits = getPhoneDigits(phoneNumber);

    if (!isNonEmptyString(digits)) {
      return null;
    }

    const [person] = await this.findPeopleByPhoneOrThrow(digits);

    if (isDefined(person)) {
      return toMatchedPerson(person);
    }

    const personName = splitCallerName(name);
    const namesake =
      isNameMatchingEnabled && isDefined(personName)
        ? await this.findNamesakeWithoutPhoneOrThrow({ digits, personName })
        : null;

    if (isDefined(namesake) || !canCreatePerson) {
      return namesake;
    }

    return this.createPersonOrWarn({ digits, personName });
  }

  private findPeopleByPhoneOrThrow(digits: string): Promise<PersonNode[]> {
    return this.findPeopleOnPageOrThrow({
      digits,
      after: undefined,
      pageNumber: 1,
    });
  }

  private async findNamesakeWithoutPhoneOrThrow({
    digits,
    personName: { firstName, lastName },
  }: {
    digits: string;
    personName: PersonName;
  }): Promise<MatchedPerson | null> {
    if (!isNonEmptyString(lastName)) {
      return null;
    }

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
          node: { id: true, name: { firstName: true, lastName: true } },
        },
      },
    });

    if (!isDefined(people)) {
      throw new Error('People query returned no connection');
    }

    if (people.edges.length !== 1) {
      return null;
    }

    const namesake = toMatchedPerson(people.edges[0].node);

    try {
      const { updatePeople } = await this.coreApiClient.mutation({
        updatePeople: {
          __args: {
            filter: {
              and: [{ id: { eq: namesake.id } }, PERSON_WITHOUT_PHONE_FILTER],
            },
            data: { phones: { primaryPhoneNumber: `+${digits}` } },
          },
          id: true,
        },
      });

      if (isNonEmptyArray(updatePeople)) {
        return namesake;
      }
    } catch (error) {
      console.warn(
        `[allo] Could not add the caller's number to person ${namesake.id}: ${toErrorMessage(error)}`,
      );

      return null;
    }

    // A concurrent delivery may have just given the namesake this number
    const refreshedNamesake = await this.findPersonOrThrow({
      id: { eq: namesake.id },
    });

    if (
      !isDefined(refreshedNamesake) ||
      !hasPhone({ person: refreshedNamesake, digits })
    ) {
      return null;
    }

    return namesake;
  }

  private async createPersonOrWarn({
    digits,
    personName,
  }: {
    digits: string;
    personName: PersonName | undefined;
  }): Promise<MatchedPerson | null> {
    const id = computeAlloRecordId(`person:${digits}`);

    try {
      return await this.insertPersonOrThrow({ id, digits, personName });
    } catch (error) {
      const existingPerson = await this.findPersonOrThrow({ id: { eq: id } });

      if (isDefined(existingPerson)) {
        return hasPhone({ person: existingPerson, digits })
          ? toMatchedPerson(existingPerson)
          : null;
      }

      // Like deleted calls, a person deleted after the app created it stays deleted
      if (
        !isDefined(
          await this.findPersonOrThrow({
            id: { eq: id },
            deletedAt: { is: 'NOT_NULL' },
          }),
        )
      ) {
        console.warn(
          `[allo] Could not create a person for the caller: ${toErrorMessage(error)}`,
        );
      }

      return null;
    }
  }

  private async findPersonOrThrow(filter: {
    id: { eq: string };
    deletedAt?: { is: 'NOT_NULL' };
  }): Promise<PersonNode | undefined> {
    const { people } = await this.coreApiClient.query({
      people: {
        __args: { filter, first: 1 },
        edges: { node: PERSON_NODE_SELECTION },
      },
    });

    if (!isDefined(people)) {
      throw new Error('People query returned no connection');
    }

    return people.edges[0]?.node;
  }

  private async insertPersonOrThrow({
    id,
    digits,
    personName,
  }: {
    id: string;
    digits: string;
    personName: PersonName | undefined;
  }): Promise<MatchedPerson> {
    const { createPerson } = await this.coreApiClient.mutation({
      createPerson: {
        __args: {
          data: {
            id,
            ...(isDefined(personName) ? { name: personName } : {}),
            phones: { primaryPhoneNumber: `+${digits}` },
          },
        },
        id: true,
        name: { firstName: true, lastName: true },
      },
    });

    if (!isDefined(createPerson)) {
      throw new Error('Create person returned no record');
    }

    return toMatchedPerson(createPerson);
  }

  private async findPeopleOnPageOrThrow({
    digits,
    after,
    pageNumber,
  }: {
    digits: string;
    after: string | undefined;
    pageNumber: number;
  }): Promise<PersonNode[]> {
    // Twenty stores the calling code apart from the number, and its length is unknown here
    const storedNumberCandidates = Array.from(
      { length: CALLING_CODE_MAX_DIGITS + 1 },
      (_, callingCodeLength) => digits.slice(callingCodeLength),
    );
    const { people } = await this.coreApiClient.query({
      people: {
        __args: {
          filter: {
            or: [
              {
                phones: { primaryPhoneNumber: { in: storedNumberCandidates } },
              },
              ...storedNumberCandidates.map((storedNumber) => ({
                phones: { additionalPhones: { like: `%"${storedNumber}"%` } },
              })),
            ],
          },
          first: PEOPLE_PER_PAGE,
          ...(isDefined(after) ? { after } : {}),
        },
        edges: { node: PERSON_NODE_SELECTION },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });

    if (!isDefined(people)) {
      throw new Error('People query returned no connection');
    }

    const matchingPeople = people.edges
      .map((edge: { node: PersonNode }) => edge.node)
      .filter((person: PersonNode) => hasPhone({ person, digits }));
    const { hasNextPage, endCursor } = people.pageInfo;

    if (
      !hasNextPage ||
      !isNonEmptyString(endCursor) ||
      pageNumber >= PEOPLE_PAGES_MAX
    ) {
      return matchingPeople;
    }

    return [
      ...matchingPeople,
      ...(await this.findPeopleOnPageOrThrow({
        digits,
        after: endCursor,
        pageNumber: pageNumber + 1,
      })),
    ];
  }

  async findWorkspaceMemberIdByEmailOrThrow(
    email: string | null,
  ): Promise<string | null> {
    if (!isNonEmptyString(email)) {
      return null;
    }

    const { workspaceMembers } = await this.coreApiClient.query({
      workspaceMembers: {
        __args: {
          filter: {
            userEmail: { ilike: escapeLikePattern(email.trim()) },
          },
          first: 1,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(workspaceMembers)) {
      throw new Error('Workspace members query returned no connection');
    }

    return workspaceMembers.edges[0]?.node.id ?? null;
  }
}
