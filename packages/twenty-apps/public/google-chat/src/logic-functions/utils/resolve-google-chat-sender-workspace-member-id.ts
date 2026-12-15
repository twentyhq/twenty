import { type CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { createGoogleChatUserLink } from 'src/logic-functions/data/create-google-chat-user-link';
import { findGoogleChatUserLinks } from 'src/logic-functions/data/find-google-chat-user-links';
import { findWorkspaceMemberIdByEmail } from 'src/logic-functions/data/find-workspace-member-id-by-email';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';

export const resolveGoogleChatSenderWorkspaceMemberId = async ({
  client,
  sender,
}: {
  client: Pick<CoreApiClient, 'query' | 'mutation'>;
  sender: GoogleChatSender;
}): Promise<string | undefined> => {
  const { googleChatUserId, email } = sender;
  const links = await findGoogleChatUserLinks({
    client,
    filter: { googleChatUserId },
  });
  const linkedWorkspaceMemberId = links
    .map((link) => link.workspaceMemberId)
    .find(isDefined);

  if (isDefined(linkedWorkspaceMemberId) || !isDefined(email)) {
    return linkedWorkspaceMemberId;
  }

  const workspaceMemberId = await findWorkspaceMemberIdByEmail({
    client,
    email,
  });

  if (isDefined(workspaceMemberId)) {
    await createGoogleChatUserLink({
      client,
      name: sender.displayName,
      googleChatUserId,
      email,
      workspaceMemberId,
    }).catch((error: unknown) =>
      console.warn('[google-chat] could not save the user link', error),
    );
  }

  return workspaceMemberId;
};
