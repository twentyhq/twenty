import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { buildAccentInsensitiveLikePattern } from 'src/logic-functions/utils/build-accent-insensitive-like-pattern.util';
import { splitMessengerUserName } from 'src/logic-functions/utils/split-messenger-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

type PersonNameRecord = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  messengerProfile?: {
    primaryLinkUrl?: string | null;
    secondaryLinks?: { url?: string | null }[] | null;
  } | null;
};

const normalizeName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/\s+/)
    .filter(isNonEmptyString)
    .join(' ');

const hasMessengerProfile = ({ messengerProfile }: PersonNameRecord) =>
  isNonEmptyString(messengerProfile?.primaryLinkUrl) ||
  (messengerProfile?.secondaryLinks ?? []).some(({ url }) =>
    isNonEmptyString(url),
  );

// A homonym, or a person already linked to another Messenger account, is not a match
export const findPersonIdByMessengerUserName = async (
  user: Pick<UnipileUser, 'display_name' | 'public_identifier'>,
): Promise<string | undefined> => {
  const splitName = splitMessengerUserName(user);

  // A single word is too weak to tell two people apart
  if (!isDefined(splitName) || !isNonEmptyString(splitName.lastName)) {
    return undefined;
  }

  const name = normalizeName(`${splitName.firstName} ${splitName.lastName}`);

  const lastNameWords = splitName.lastName.split(/\s+/);
  const lastNameWord = lastNameWords[lastNameWords.length - 1] ?? '';

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          and: [
            {
              name: {
                firstName: {
                  ilike: `${buildAccentInsensitiveLikePattern(splitName.firstName)}%`,
                },
              },
            },
            {
              name: {
                lastName: {
                  ilike: `%${buildAccentInsensitiveLikePattern(lastNameWord)}%`,
                },
              },
            },
          ],
        },
        first: 50,
      },
      pageInfo: { hasNextPage: true },
      edges: {
        node: {
          id: true,
          name: { firstName: true, lastName: true },
          messengerProfile: {
            primaryLinkUrl: true,
            secondaryLinks: { url: true },
          },
        },
      },
    },
  });

  // Uniqueness cannot be told from a partial page
  if (people?.pageInfo?.hasNextPage === true) {
    return undefined;
  }

  const matchingPeople = (people?.edges ?? [])
    .map((edge: { node: PersonNameRecord }) => edge.node)
    .filter(
      (person: PersonNameRecord) =>
        normalizeName(
          `${person.name?.firstName ?? ''} ${person.name?.lastName ?? ''}`,
        ) === name,
    );

  const [person] = matchingPeople;

  return matchingPeople.length === 1 &&
    isDefined(person) &&
    !hasMessengerProfile(person)
    ? person.id
    : undefined;
};
