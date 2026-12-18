import { MessageFolderImportPolicy } from 'twenty-shared/types';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-excluded-category-labels.constant';
import { MESSAGING_GMAIL_FOLDERS_WITH_CATEGORY_EXCLUSIONS } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-folders-with-category-exclusions.constant';
import { isOwnDomainMailingListMessage } from 'src/modules/messaging/message-import-manager/drivers/gmail/utils/is-own-domain-mailing-list-message.util';
import { type MessageWithParticipants } from 'src/modules/messaging/message-import-manager/types/message.type';

const GMAIL_FORUMS_CATEGORY_LABEL = 'CATEGORY_FORUMS';

export const filterGmailMessagesByFolderPolicy = <
  TMessage extends Pick<MessageWithParticipants, 'labelIds' | 'messageHeaders'>,
>({
  messages,
  messageChannel,
  connectedAccount,
}: {
  messages: TMessage[];
  messageChannel: Pick<MessageChannelEntity, 'messageFolderImportPolicy'> & {
    messageFolders?: Pick<MessageFolderEntity, 'externalId' | 'isSynced'>[];
  };
  connectedAccount: Pick<ConnectedAccountEntity, 'handle' | 'handleAliases'>;
}): TMessage[] => {
  const { messageFolders, messageFolderImportPolicy } = messageChannel;

  if (messageFolderImportPolicy === MessageFolderImportPolicy.ALL_FOLDERS) {
    return messages;
  }

  const syncedFolderExternalIds = (messageFolders ?? [])
    .filter((folder) => folder.isSynced && folder.externalId)
    .map((folder) => folder.externalId);

  return messages.filter((message) => {
    const messageLabelIds = message.labelIds ?? [];

    const messageIsInAtLeastOneSyncedFolder = messageLabelIds.some((labelId) =>
      syncedFolderExternalIds.includes(labelId),
    );

    if (!messageIsInAtLeastOneSyncedFolder) {
      return false;
    }

    const messageIsInSyncedCustomFolder = messageLabelIds.some(
      (labelId) =>
        syncedFolderExternalIds.includes(labelId) &&
        !MESSAGING_GMAIL_FOLDERS_WITH_CATEGORY_EXCLUSIONS.includes(labelId),
    );

    if (messageIsInSyncedCustomFolder) {
      return true;
    }

    const excludedCategoryLabelIds = messageLabelIds.filter((labelId) =>
      MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS.includes(labelId),
    );

    if (excludedCategoryLabelIds.length === 0) {
      return true;
    }

    const isOnlyInForumsCategory = excludedCategoryLabelIds.every(
      (labelId) => labelId === GMAIL_FORUMS_CATEGORY_LABEL,
    );

    return (
      isOnlyInForumsCategory &&
      isOwnDomainMailingListMessage({
        messageHeaders: message.messageHeaders ?? [],
        connectedAccount,
      })
    );
  });
};
