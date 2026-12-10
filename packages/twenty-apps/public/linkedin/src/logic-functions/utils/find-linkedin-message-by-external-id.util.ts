import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

type LinkedinMessageAssociationRecord = {
  direction: 'INCOMING' | 'OUTGOING';
  messageId: string;
  message: { messageThreadId: string | null } | null;
};

export const findLinkedinMessageByExternalId = async ({
  messageChannelId,
  messageExternalId,
}: {
  messageChannelId: string;
  messageExternalId: string;
}): Promise<
  | {
      direction: LinkedinMessageAssociationRecord['direction'];
      messageId: string;
      messageThreadId: string;
    }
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

  const association: LinkedinMessageAssociationRecord | undefined =
    messageChannelMessageAssociations?.edges?.[0]?.node;
  const messageThreadId = association?.message?.messageThreadId;

  if (!isDefined(association) || !isDefined(messageThreadId)) {
    return undefined;
  }

  return {
    direction: association.direction,
    messageId: association.messageId,
    messageThreadId,
  };
};
