import { type CoreApiClient } from 'twenty-client-sdk/core';

export const destroyGoogleChatUserLink = async ({
  client,
  id,
}: {
  client: Pick<CoreApiClient, 'mutation'>;
  id: string;
}): Promise<void> => {
  await client.mutation({
    destroyGoogleChatUserLink: {
      __args: { id },
      id: true,
    },
  });
};
