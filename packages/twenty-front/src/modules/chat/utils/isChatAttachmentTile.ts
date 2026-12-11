import { isNonEmptyString } from '@sniptt/guards';
import { FILE_CATEGORIES } from 'twenty-shared/types';

import { isPreviewableChatAttachment } from '@/chat/utils/isPreviewableChatAttachment';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFieldFilesValueCategory } from '@/object-record/record-field/ui/utils/getFieldFilesValueCategory';

export const isChatAttachmentTile = ({
  attachment,
  isLoneImage,
}: {
  attachment: FieldFilesValue;
  isLoneImage: boolean;
}) => {
  if (!isNonEmptyString(attachment.url) || attachment.isDeleted) {
    return false;
  }

  const fileCategory = getFieldFilesValueCategory(attachment);

  if (fileCategory === FILE_CATEGORIES.AUDIO) {
    return false;
  }

  if (fileCategory === FILE_CATEGORIES.VIDEO) {
    return isPreviewableChatAttachment(attachment);
  }

  return fileCategory !== FILE_CATEGORIES.IMAGE || !isLoneImage;
};
