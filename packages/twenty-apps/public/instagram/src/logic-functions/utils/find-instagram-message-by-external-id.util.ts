import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

export const findInstagramMessageByExternalId = async ({
  messageChannelId,
  messageExternalId,
}: {
  messageChannelId: string;
  messageExternalId: string;
}): Promise<
  | { isOutgoing: boolean; messageId: string; messageThreadId: string }
  | undefined
> => {
  const { messageChannelMessageAssociations } = await new CoreApiClient({
    runAs: 'application',
  }).query({
    messageChannelMessageAssociations: {
      __args: {
        filter: {
          messageChannelId: { eq: messageChannelId },
          messageExternalId: { eq: messageExternalId },
        },
        first: 1,
      },
      edges: {
        node: {
          direction: true,
          messageId: true,
          message: { messageThreadId: true },
        },
      },
    },
  });

  const association = messageChannelMessageAssociations?.edges?.[0]?.node;
  const messageId = association?.messageId;
  const messageThreadId = association?.message?.messageThreadId;

  if (!isDefined(messageId) || !isDefined(messageThreadId)) {
    return undefined;
  }

  return {
    isOutgoing: association?.direction === 'OUTGOING',
    messageId,
    messageThreadId,
  };
};
