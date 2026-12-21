import { type CoreApiClient } from 'twenty-client-sdk/core';

export const createGoogleChatUserLink = async ({
  client,
  name,
  googleChatUserId,
  email,
  workspaceMemberId,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  name: string;
  googleChatUserId: string;
  email: string;
  workspaceMemberId: string;
}): Promise<void> => {
  await client.mutation({
    createGoogleChatUserLink: {
      __args: {
        data: { name, googleChatUserId, email, workspaceMemberId },
      },
      id: true,
    },
  });
};
