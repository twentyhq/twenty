import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type GetOneMessageListResponse } from 'src/modules/messaging/message-import-manager/types/get-message-lists-response.type';

export const isMessageListFullSync = ({
  messageChannel,
  messageLists,
}: {
  messageChannel: Pick<MessageChannelEntity, 'syncCursor'>;
  messageLists: Pick<GetOneMessageListResponse, 'previousSyncCursor'>[];
}): boolean =>
  isNonEmptyArray(messageLists) &&
  !isNonEmptyString(messageChannel.syncCursor) &&
  messageLists.every(
    (messageList) => !isNonEmptyString(messageList.previousSyncCursor),
  );
