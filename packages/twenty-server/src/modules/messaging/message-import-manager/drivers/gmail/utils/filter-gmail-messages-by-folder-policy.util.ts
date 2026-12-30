import { MessageFolderImportPolicy } from 'twenty-shared/types';
import { type MessageChannelEntity } from 'src/engine/metadata-modules/message-channel/entities/message-channel.entity';
import { type MessageFolderEntity } from 'src/engine/metadata-modules/message-folder/entities/message-folder.entity';
import { MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-excluded-category-labels.constant';
import { MESSAGING_GMAIL_FOLDERS_WITH_CATEGORY_EXCLUSIONS } from 'src/modules/messaging/message-import-manager/drivers/gmail/constants/messaging-gmail-folders-with-category-exclusions.constant';
import { computeGmailExcludedLabels } from 'src/modules/messaging/message-import-manager/drivers/gmail/utils/compute-gmail-excluded-labels.util';
import { type MessageWithParticipants } from 'src/modules/messaging/message-import-manager/types/message.type';

export const filterGmailMessagesByFolderPolicy = (
  messages: MessageWithParticipants[],
  messageChannel: Pick<
    MessageChannelEntity,
    'messageFolderImportPolicy' | 'excludeGroupEmails'
  > & {
    messageFolders?: Pick<MessageFolderEntity, 'externalId' | 'isSynced'>[];
  },
): MessageWithParticipants[] => {
  const { messageFolders, messageFolderImportPolicy, excludeGroupEmails } =
    messageChannel;

  if (messageFolderImportPolicy === MessageFolderImportPolicy.ALL_FOLDERS) {
    return messages;
  }

  const syncedFolderExternalIds = (messageFolders ?? [])
    .filter((folder) => folder.isSynced && folder.externalId)
    .map((folder) => folder.externalId);

  const excludedCategoryLabels = computeGmailExcludedLabels({
    excludedLabels: MESSAGING_GMAIL_EXCLUDED_CATEGORY_LABELS,
    excludeGroupEmails,
  });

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

    const messageHasExcludedCategoryLabel = messageLabelIds.some((labelId) =>
      excludedCategoryLabels.includes(labelId),
    );

    return !messageHasExcludedCategoryLabel;
  });
};
