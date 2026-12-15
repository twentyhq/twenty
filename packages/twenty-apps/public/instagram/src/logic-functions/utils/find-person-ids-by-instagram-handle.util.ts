import { CoreApiClient } from 'twenty-client-sdk/core';

import { escapeSqlLikePattern } from 'src/logic-functions/utils/escape-sql-like-pattern.util';
import { type InstagramPersonRecord } from 'src/types/instagram-person-record.type';
import { getInstagramUsername } from 'src/utils/get-instagram-username.util';

const STORED_USERNAME_ENDINGS = ['', '/%', '?%', '#%'];

export const findPersonIdsByInstagramHandle = async (
  handle: string,
): Promise<string[]> => {
  const username = getInstagramUsername(handle);

  if (username === undefined) {
    return [];
  }

  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          or: STORED_USERNAME_ENDINGS.map((ending) => ({
            instagramProfile: {
              primaryLinkUrl: {
                ilike: `%instagram.com/${escapeSqlLikePattern(username)}${ending}`,
              },
            },
          })),
        },
        first: 50,
      },
      edges: { node: { id: true, instagramProfile: { primaryLinkUrl: true } } },
    },
  });

  return (people?.edges ?? [])
    .map((edge: { node: InstagramPersonRecord }) => edge.node)
    .filter(
      (person: InstagramPersonRecord) =>
        getInstagramUsername(person.instagramProfile?.primaryLinkUrl) ===
        username,
    )
    .map((person: InstagramPersonRecord) => person.id);
};
