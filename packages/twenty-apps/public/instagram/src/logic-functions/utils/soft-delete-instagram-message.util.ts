import { CoreApiClient } from 'twenty-client-sdk/core';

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
      edges: { node: { id: true, messageId: true } },
    },
  });

  const associations: { id: string; messageId: string }[] = (
    messageChannelMessageAssociations?.edges ?? []
  ).map((edge: { node: { id: string; messageId: string } }) => edge.node);

  if (associations.length === 0) {
    return false;
  }

  // Message first: if the association delete fails, a retry still finds it and its messageId
  await client.mutation({
    deleteMessages: {
      __args: {
        filter: {
          id: { in: associations.map(({ messageId }) => messageId) },
        },
      },
      id: true,
    },
  });
  await client.mutation({
    deleteMessageChannelMessageAssociations: {
      __args: {
        filter: { id: { in: associations.map(({ id }) => id) } },
      },
      id: true,
    },
  });

  return true;
};
