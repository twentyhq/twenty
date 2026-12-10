import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { getPhoneDigits } from 'src/logic-functions/utils/get-phone-digits.util';

type PersonPhonesRecord = {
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

const CALLING_CODE_MAX_DIGITS = 3;
const PEOPLE_PER_PAGE = 200;
const MAX_PAGES = 5;

// Twenty stores the calling code apart from the number, and its length is unknown here
const getStoredNumberCandidates = (digits: string): string[] =>
  Array.from({ length: CALLING_CODE_MAX_DIGITS + 1 }, (_, callingCodeLength) =>
    digits.slice(callingCodeLength),
  );

const getPersonPhones = (
  person: Pick<PersonPhonesRecord, 'phones'>,
): Array<{ callingCode?: string | null; number?: string | null }> => [
  {
    callingCode: person.phones?.primaryPhoneCallingCode,
    number: person.phones?.primaryPhoneNumber,
  },
  ...(person.phones?.additionalPhones ?? []),
];

const hasPhone = ({
  person,
  digits,
}: {
  person: Pick<PersonPhonesRecord, 'phones'>;
  digits: string;
}): boolean =>
  getPersonPhones(person).some(
    ({ callingCode, number }) =>
      getPhoneDigits(callingCode) + getPhoneDigits(number) === digits,
  );

export const findPersonIdsByPhoneOrThrow = async ({
  coreApiClient,
  phoneNumber,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  phoneNumber: string;
}): Promise<string[]> => {
  const digits = getPhoneDigits(phoneNumber);

  if (!isNonEmptyString(digits)) {
    return [];
  }

  const storedNumberCandidates = getStoredNumberCandidates(digits);
  const personIds: string[] = [];
  let after: string | undefined;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { people } = await coreApiClient.query({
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

    personIds.push(
      ...people.edges
        .map((edge: { node: PersonPhonesRecord }) => edge.node)
        .filter((person: PersonPhonesRecord) => hasPhone({ person, digits }))
        .map((person: PersonPhonesRecord) => person.id),
    );

    if (
      !people.pageInfo.hasNextPage ||
      !isNonEmptyString(people.pageInfo.endCursor)
    ) {
      break;
    }

    after = people.pageInfo.endCursor;
  }

  return personIds;
};
