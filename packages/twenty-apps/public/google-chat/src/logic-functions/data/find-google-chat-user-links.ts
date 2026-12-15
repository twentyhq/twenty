import { isNonEmptyString } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_USER_LINKS_PAGE_SIZE } from 'src/logic-functions/constants/google-chat-user-links-page-size';
import { collectConnectionNodesOrThrow } from 'src/logic-functions/data/collect-connection-nodes-or-throw';
import { type GoogleChatUserLink } from 'src/logic-functions/types/google-chat-user-link.type';

type GoogleChatUserLinkFilter = {
  id?: string;
  googleChatUserId?: string;
  workspaceMemberId?: string;
};

type GoogleChatUserLinkNode = {
  id?: string | null;
  googleChatUserId?: string | null;
  workspaceMemberId?: string | null;
};

const toOptionalString = (value: string | null | undefined) =>
  isNonEmptyString(value) ? value : undefined;

const toGoogleChatUserLink = (
  node: GoogleChatUserLinkNode,
): GoogleChatUserLink | undefined => {
  if (!isNonEmptyString(node.id)) {
    return undefined;
  }

  return {
    id: node.id,
    googleChatUserId: toOptionalString(node.googleChatUserId),
    workspaceMemberId: toOptionalString(node.workspaceMemberId),
  };
};

export const findGoogleChatUserLinks = async ({
  client,
  filter = {},
}: {
  client: Pick<CoreApiClient, 'query'>;
  filter?: GoogleChatUserLinkFilter;
}): Promise<GoogleChatUserLink[]> => {
  const recordFilter = Object.fromEntries(
    Object.entries(filter)
      .filter(([, value]) => isDefined(value))
      .map(([field, value]) => [field, { eq: value }]),
  );

  const nodes = await collectConnectionNodesOrThrow<GoogleChatUserLinkNode>({
    fetchPage: async (after) =>
      (
        await client.query({
          googleChatUserLinks: {
            __args: {
              filter: recordFilter,
              first: GOOGLE_CHAT_USER_LINKS_PAGE_SIZE,
              ...(isNonEmptyString(after) ? { after } : {}),
            },
            edges: {
              node: {
                id: true,
                googleChatUserId: true,
                workspaceMemberId: true,
              },
            },
            pageInfo: { hasNextPage: true, endCursor: true },
          },
        })
      ).googleChatUserLinks,
  });

  return nodes.map(toGoogleChatUserLink).filter(isDefined);
};
