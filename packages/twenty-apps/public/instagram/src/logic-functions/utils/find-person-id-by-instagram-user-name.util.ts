import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern.util';
import { splitInstagramUserName } from 'src/logic-functions/utils/split-instagram-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

type PersonNameRecord = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  instagramProfile?: {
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

const hasInstagramProfile = ({ instagramProfile }: PersonNameRecord) =>
  isNonEmptyString(instagramProfile?.primaryLinkUrl) ||
  (instagramProfile?.secondaryLinks ?? []).some(({ url }) =>
    isNonEmptyString(url),
  );

// A homonym, or a person already linked to another Instagram account, is not a match
export const findPersonIdByInstagramUserName = async (
  user: Pick<UnipileUser, 'display_name' | 'public_identifier'>,
): Promise<string | undefined> => {
  const splitName = splitInstagramUserName(user);

  // A single word is too weak to tell two people apart
  if (!isDefined(splitName) || !isNonEmptyString(splitName.lastName)) {
    return undefined;
  }

  const name = normalizeName(`${splitName.firstName} ${splitName.lastName}`);

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          name: {
            firstName: {
              ilike: `${escapeSqlLikePattern(splitName.firstName)}%`,
            },
          },
        },
        first: 50,
      },
      edges: {
        node: {
          id: true,
          name: { firstName: true, lastName: true },
          instagramProfile: {
            primaryLinkUrl: true,
            secondaryLinks: { url: true },
          },
        },
      },
    },
  });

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
    !hasInstagramProfile(person)
    ? person.id
    : undefined;
};
