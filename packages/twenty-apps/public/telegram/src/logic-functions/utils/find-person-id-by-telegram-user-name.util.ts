import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { getTelegramUserName } from 'src/logic-functions/utils/get-telegram-user-name.util';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

type PersonNameRecord = {
  id: string;
  name?: { firstName?: string | null; lastName?: string | null } | null;
  telegramHandle?: string | null;
};

const PEOPLE_SHARING_FIRST_NAME_MAX_COUNT = 200;

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, (character) => `\\${character}`);

const normalizeName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .split(/\s+/)
    .filter(isNonEmptyString)
    .join(' ');

// Telegram rarely shares phone numbers, so a person already in Twenty is often only findable by name.
// A homonym or a person already linked to another Telegram account is not a match.
export const findPersonIdByTelegramUserName = async (
  user: Pick<UnipileUser, 'display_name' | 'specifics'>,
): Promise<string | undefined> => {
  const userName = getTelegramUserName(user);
  const name = normalizeName(userName);
  const [firstWord] = userName.split(/\s+/);

  // A single word is too weak to tell two people apart
  if (
    !/\p{L}/u.test(name) ||
    !name.includes(' ') ||
    !isNonEmptyString(firstWord)
  ) {
    return undefined;
  }

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          name: { firstName: { ilike: `${escapeLikePattern(firstWord)}%` } },
        },
        first: PEOPLE_SHARING_FIRST_NAME_MAX_COUNT,
      },
      totalCount: true,
      edges: {
        node: {
          id: true,
          name: { firstName: true, lastName: true },
          telegramHandle: true,
        },
      },
    },
  });

  const candidates = people?.edges ?? [];

  // Without every candidate in hand, a second person with the same name could be missed
  if ((people?.totalCount ?? 0) > candidates.length) {
    return undefined;
  }

  const matchingPeople = candidates
    .map((edge: { node: PersonNameRecord }) => edge.node)
    .filter(
      (person: PersonNameRecord) =>
        normalizeName(
          `${person.name?.firstName ?? ''} ${person.name?.lastName ?? ''}`,
        ) === name,
    );

  if (matchingPeople.length !== 1) {
    return undefined;
  }

  const [person] = matchingPeople;

  return isDefined(person) && !isNonEmptyString(person.telegramHandle)
    ? person.id
    : undefined;
};
