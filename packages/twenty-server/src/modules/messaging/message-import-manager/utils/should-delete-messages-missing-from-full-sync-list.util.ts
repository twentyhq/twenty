import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';

import { MessageFolderImportPolicy } from 'twenty-shared/types';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type GetOneMessageListResponse } from 'src/modules/messaging/message-import-manager/types/get-message-lists-response.type';

// Under SELECTED_FOLDERS the list only covers the synced folders, so a message missing from it may still be in the mailbox (e.g. archived in Gmail)
export const shouldDeleteMessagesMissingFromFullSyncList = ({
  messageChannel,
  messageLists,
}: {
  messageChannel: Pick<
    MessageChannelEntity,
    'syncCursor' | 'messageFolderImportPolicy'
  >;
  messageLists: Pick<GetOneMessageListResponse, 'previousSyncCursor'>[];
}): boolean => {
  if (
    messageChannel.messageFolderImportPolicy !==
    MessageFolderImportPolicy.ALL_FOLDERS
  ) {
    return false;
  }

  if (!isNonEmptyArray(messageLists)) {
    return false;
  }

  return (
    !isNonEmptyString(messageChannel.syncCursor) &&
    messageLists.every(
      (messageList) => !isNonEmptyString(messageList.previousSyncCursor),
    )
  );
};
