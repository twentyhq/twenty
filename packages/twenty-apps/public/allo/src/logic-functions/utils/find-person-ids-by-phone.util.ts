import { type CoreApiClient } from 'twenty-client-sdk/core';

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

const getDigits = (value: string | null | undefined): string =>
  (value ?? '').replace(/\D/g, '');

// Twenty stores the calling code apart from the number, and its length is unknown here
const getStoredNumberCandidates = (digits: string): string[] =>
  Array.from({ length: CALLING_CODE_MAX_DIGITS + 1 }, (_, callingCodeLength) =>
    digits.slice(callingCodeLength),
  );

const getPersonPhones = (
  person: PersonPhonesRecord,
): Array<{ callingCode?: string | null; number?: string | null }> => [
  {
    callingCode: person.phones?.primaryPhoneCallingCode,
    number: person.phones?.primaryPhoneNumber,
  },
  ...(person.phones?.additionalPhones ?? []),
];

const hasPhone = (person: PersonPhonesRecord, digits: string): boolean =>
  getPersonPhones(person).some(
    ({ callingCode, number }) =>
      getDigits(callingCode) + getDigits(number) === digits,
  );

export const findPersonIdsByPhone = async ({
  coreApiClient,
  phoneNumber,
}: {
  coreApiClient: Pick<CoreApiClient, 'query'>;
  phoneNumber: string;
}): Promise<string[]> => {
  const digits = getDigits(phoneNumber);

  if (digits.length === 0) {
    return [];
  }

  const storedNumberCandidates = getStoredNumberCandidates(digits);

  const { people } = await coreApiClient.query({
    people: {
      __args: {
        filter: {
          or: [
            { phones: { primaryPhoneNumber: { in: storedNumberCandidates } } },
            ...storedNumberCandidates.map((storedNumber) => ({
              phones: { additionalPhones: { like: `%"${storedNumber}"%` } },
            })),
          ],
        },
        first: 50,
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
    },
  });

  return (people?.edges ?? [])
    .map((edge: { node: PersonPhonesRecord }) => edge.node)
    .filter((person: PersonPhonesRecord) => hasPhone(person, digits))
    .map((person: PersonPhonesRecord) => person.id);
};
