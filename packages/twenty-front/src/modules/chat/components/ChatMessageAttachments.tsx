import { styled } from '@linaria/react';
import { FILE_CATEGORIES } from 'twenty-shared/types';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { ChatMessageAttachment } from '@/chat/components/ChatMessageAttachment';
import { getChatAttachmentFileName } from '@/chat/utils/getChatAttachmentFileName';
import { isChatAttachmentTile } from '@/chat/utils/isChatAttachmentTile';
import { isPreviewableChatAttachment } from '@/chat/utils/isPreviewableChatAttachment';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFieldFilesValueCategory } from '@/object-record/record-field/ui/utils/getFieldFilesValueCategory';
import { useOpenFilePreview } from '@/ui/field/display/hooks/useOpenFilePreview';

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
    isChatAttachmentTile({ attachment, isLoneImage }),
  );
  const galleryAttachments = tileAttachments.filter(
    isPreviewableChatAttachment,
  );

  const renderAttachment = (attachment: FieldFilesValue) => {
    if (!tileAttachments.includes(attachment)) {
      return (
        <ChatMessageAttachment key={attachment.fileId} file={attachment} />
      );
    }

    return (
      <ChatAttachmentTile
        key={attachment.fileId}
        fileName={getChatAttachmentFileName(attachment)}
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
