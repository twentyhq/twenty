import { CoreApiClient } from 'twenty-client-sdk/core';

import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern.util';
import { type InstagramPersonRecord } from 'src/types/instagram-person-record.type';
import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

const STORED_USERNAME_ENDINGS = ['', '/%', '?%', '#%'];

const getPersonInstagramUrls = ({
  instagramProfile,
}: InstagramPersonRecord): (string | null | undefined)[] => [
  instagramProfile?.primaryLinkUrl,
  ...(instagramProfile?.secondaryLinks ?? []).map(({ url }) => url),
];

export const findPersonIdsByInstagramHandle = async (
  handle: string,
): Promise<string[]> => {
  const username = getInstagramUsername(handle);

  if (username === undefined) {
    return [];
  }

  const usernamePattern = `%instagram.com/${escapeSqlLikePattern(username)}`;

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          or: [
            ...STORED_USERNAME_ENDINGS.map((ending) => ({
              instagramProfile: {
                primaryLinkUrl: { ilike: `${usernamePattern}${ending}` },
              },
            })),
            {
              instagramProfile: {
                secondaryLinks: { ilike: `${usernamePattern}%` },
              },
            },
          ],
        },
        first: 50,
      },
      edges: {
        node: {
          id: true,
          instagramProfile: {
            primaryLinkUrl: true,
            secondaryLinks: { url: true },
          },
        },
      },
    },
  });

  return (people?.edges ?? [])
    .map((edge: { node: InstagramPersonRecord }) => edge.node)
    .filter((person: InstagramPersonRecord) =>
      getPersonInstagramUrls(person).some(
        (url) => getInstagramUsername(url) === username,
      ),
    )
    .map((person: InstagramPersonRecord) => person.id);
};
