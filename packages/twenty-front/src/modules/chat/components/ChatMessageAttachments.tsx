import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { FILE_CATEGORIES } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';

import { PREVIEWABLE_EXTENSIONS } from '@/activities/files/constants/PreviewableExtensions';
import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { ChatMessageAttachment } from '@/chat/components/ChatMessageAttachment';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFieldFilesValueCategory } from '@/object-record/record-field/ui/utils/getFieldFilesValueCategory';
import { useOpenFilePreview } from '@/ui/field/display/hooks/useOpenFilePreview';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

const StyledAttachments = styled.div<{ isRightAligned: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[1]};
  justify-content: ${({ isRightAligned }) =>
    isRightAligned ? 'flex-end' : 'flex-start'};
  margin-top: ${themeCssVariables.spacing[2]};
  width: 100%;

  &:first-child {
    margin-top: 0;
  }
`;

const getAttachmentFileName = ({
  label,
  extension,
}: Pick<FieldFilesValue, 'label' | 'extension'>) =>
  isNonEmptyString(extension) &&
  !label.toLowerCase().endsWith(extension.toLowerCase())
    ? `${label}${extension}`
    : label;

const isPreviewableAttachment = (attachment: FieldFilesValue) =>
  PREVIEWABLE_EXTENSIONS.includes(
    getFileNameAndExtension(getAttachmentFileName(attachment))
      .extension.replace('.', '')
      .toLowerCase(),
  );

const isTileAttachment = ({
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
    return isPreviewableAttachment(attachment);
  }

  return fileCategory !== FILE_CATEGORIES.IMAGE || !isLoneImage;
};

type ChatMessageAttachmentsProps = {
  files: FieldFilesValue[];
  isRightAligned: boolean;
};

export const ChatMessageAttachments = ({
  files,
  isRightAligned,
}: ChatMessageAttachmentsProps) => {
  const { openFilePreviewGallery } = useOpenFilePreview();
  const isLoneImage =
    files.length === 1 &&
    getFieldFilesValueCategory(files[0]) === FILE_CATEGORIES.IMAGE;
  const tileAttachments = files.filter((attachment) =>
    isTileAttachment({ attachment, isLoneImage }),
  );
  const galleryAttachments = tileAttachments.filter(isPreviewableAttachment);

  const renderAttachment = (attachment: FieldFilesValue) => {
    if (!tileAttachments.includes(attachment)) {
      return (
        <ChatMessageAttachment key={attachment.fileId} file={attachment} />
      );
    }

    return (
      <ChatAttachmentTile
        key={attachment.fileId}
        fileName={getAttachmentFileName(attachment)}
        url={attachment.url}
        previewCacheKey={attachment.fileId}
        onClick={() =>
          openFilePreviewGallery({
            file: attachment,
            galleryFiles: galleryAttachments.includes(attachment)
              ? galleryAttachments
              : [],
          })
        }
      />
    );
  };

  return (
    <StyledAttachments isRightAligned={isRightAligned}>
      {files.map(renderAttachment)}
    </StyledAttachments>
  );
};
