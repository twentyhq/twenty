import { PREVIEWABLE_EXTENSIONS } from '@/activities/files/constants/PreviewableExtensions';
import { getChatAttachmentFileName } from '@/chat/utils/getChatAttachmentFileName';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

export const isPreviewableChatAttachment = (attachment: FieldFilesValue) =>
  PREVIEWABLE_EXTENSIONS.includes(
    getFileNameAndExtension(getChatAttachmentFileName(attachment))
      .extension.replace('.', '')
      .toLowerCase(),
  );
