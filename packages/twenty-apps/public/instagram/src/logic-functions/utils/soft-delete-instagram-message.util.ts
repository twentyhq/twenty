import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

// Soft delete on purpose: the message stays restorable in Twenty
export const softDeleteInstagramMessage = async ({
  messageChannelId,
  messageExternalId,
}: {
  messageChannelId: string;
  messageExternalId: string;
}): Promise<boolean> => {
  const client = new CoreApiClient({ runAs: 'application' });
  const { messageChannelMessageAssociations } = await client.query({
    messageChannelMessageAssociations: {
      __args: {
        filter: {
          messageChannelId: { eq: messageChannelId },
          messageExternalId: { eq: messageExternalId },
        },
      },
      edges: { node: { messageId: true } },
    },
  });

  const messageIds: string[] = (messageChannelMessageAssociations?.edges ?? [])
    .map((edge: { node: { messageId?: string } }) => edge.node.messageId)
    .filter(isDefined);

  if (messageIds.length === 0) {
    return false;
  }

  // Only the message: channel associations are written by the platform alone
  await client.mutation({
    deleteMessages: {
      __args: { filter: { id: { in: messageIds } } },
      id: true,
    },
  });

  return true;
};
