import { CoreApiClient } from 'twenty-client-sdk/core';

import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern.util';
import { type MessengerPersonRecord } from 'src/types/messenger-person-record.type';
import { getMessengerUsername } from 'src/utils/get-messenger-username.util';

const STORED_USERNAME_ENDINGS = ['', '/%', '?%', '&%', '#%'];

const PROFILE_URL_PREFIXES = [
  'facebook.com/',
  // id may follow other query parameters
  'facebook.com/profile.php?%id=',
  'messenger.com/t/',
  'm.me/',
];

const getPersonMessengerUrls = ({
  messengerProfile,
}: MessengerPersonRecord): (string | null | undefined)[] => [
  messengerProfile?.primaryLinkUrl,
  ...(messengerProfile?.secondaryLinks ?? []).map(({ url }) => url),
];

export const findPersonIdsByMessengerHandle = async (
  handle: string,
): Promise<string[]> => {
  const username = getMessengerUsername(handle);

  if (username === undefined) {
    return [];
  }

  const usernamePatterns = PROFILE_URL_PREFIXES.map(
    (prefix) => `%${prefix}${escapeSqlLikePattern(username)}`,
  );

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          or: usernamePatterns.flatMap((usernamePattern) => [
            ...STORED_USERNAME_ENDINGS.map((ending) => ({
              messengerProfile: {
                primaryLinkUrl: { ilike: `${usernamePattern}${ending}` },
              },
            })),
            {
              messengerProfile: {
                secondaryLinks: { ilike: `${usernamePattern}%` },
              },
            },
          ]),
        },
        first: 50,
      },
      edges: {
        node: {
          id: true,
          messengerProfile: {
            primaryLinkUrl: true,
            secondaryLinks: { url: true },
          },
        },
      },
    },
  });

  return (people?.edges ?? [])
    .map((edge: { node: MessengerPersonRecord }) => edge.node)
    .filter((person: MessengerPersonRecord) =>
      getPersonMessengerUrls(person).some(
        (url) => getMessengerUsername(url) === username,
      ),
    )
    .map((person: MessengerPersonRecord) => person.id);
};
