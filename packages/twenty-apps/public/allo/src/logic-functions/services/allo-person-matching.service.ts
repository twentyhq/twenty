import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;
// The route answers inside Allo's 20 s, and each page is an unindexed scan
const PEOPLE_PAGES_MAX = 2;

type PersonPhones = {
  id: string;
  phones?: {
    primaryPhoneNumber?: string | null;
    primaryPhoneCallingCode?: string | null;
    additionalPhones?: Array<{
      number?: string | null;
      callingCode?: string | null;
    }> | null;
  } | null;
};

// Twenty stores the calling code apart from the number, and its length is unknown here
const getStoredNumberCandidates = (digits: string): string[] =>
  Array.from({ length: CALLING_CODE_MAX_DIGITS + 1 }, (_, callingCodeLength) =>
    digits.slice(callingCodeLength),
  );

const hasPhone = ({
  person,
  digits,
}: {
  person: PersonPhones;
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

export class AlloPersonMatchingService {
  private readonly coreApiClient = new CoreApiClient();

  async findPersonIdsByPhoneOrThrow(
    phoneNumber: string | null,
  ): Promise<string[]> {
    const digits = getPhoneDigits(phoneNumber);

    if (!isNonEmptyString(digits)) {
      return [];
    }

    return this.findPersonIdsOnPageOrThrow({
      digits,
      after: undefined,
      pageNumber: 1,
    });
  }

  private async findPersonIdsOnPageOrThrow({
    digits,
    after,
    pageNumber,
  }: {
    digits: string;
    after: string | undefined;
    pageNumber: number;
  }): Promise<string[]> {
    const storedNumberCandidates = getStoredNumberCandidates(digits);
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
        edges: {
          node: {
            id: true,
            phones: {
              primaryPhoneNumber: true,
              primaryPhoneCallingCode: true,
              additionalPhones: { number: true, callingCode: true },
            },
          },
        },
        pageInfo: { hasNextPage: true, endCursor: true },
      },
    });

    if (!isDefined(people)) {
      throw new Error('People query returned no connection');
    }

    const personIds = people.edges
      .map((edge: { node: PersonPhones }) => edge.node)
      .filter((person: PersonPhones) => hasPhone({ person, digits }))
      .map((person: PersonPhones) => person.id);
    const { hasNextPage, endCursor } = people.pageInfo;

    if (
      !hasNextPage ||
      !isNonEmptyString(endCursor) ||
      pageNumber >= PEOPLE_PAGES_MAX
    ) {
      return personIds;
    }

    return [
      ...personIds,
      ...(await this.findPersonIdsOnPageOrThrow({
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
            userEmail: { ilike: email.trim().replace(/[\\%_]/g, '\\$&') },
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
