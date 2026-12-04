import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatAttachmentTile } from '@/chat/components/ChatAttachmentTile';
import { ChatMessageAttachment } from '@/chat/components/ChatMessageAttachment';
import { ChatMessageImageGrid } from '@/chat/components/ChatMessageImageGrid';
import { getChatMessageAttachmentGroups } from '@/chat/utils/getChatMessageAttachmentGroups';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { getFieldFilesValueCategory } from '@/object-record/record-field/ui/utils/getFieldFilesValueCategory';
import { useOpenFilePreview } from '@/ui/field/display/hooks/useOpenFilePreview';
import { isNonEmptyString } from '@sniptt/guards';
import { FILE_CATEGORIES } from 'twenty-shared/types';

const StyledAttachments = styled.div<{ isRightAligned: boolean }>`
  align-items: ${({ isRightAligned }) =>
    isRightAligned ? 'flex-end' : 'flex-start'};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  margin-top: ${themeCssVariables.spacing[2]};
  width: 100%;

  &:first-child {
    margin-top: 0;
  }
`;

const StyledStandaloneAttachments = styled.div<{ isRightAligned: boolean }>`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: ${({ isRightAligned }) =>
    isRightAligned ? 'flex-end' : 'flex-start'};
  width: 100%;
`;

const getAttachmentFileName = ({
  label,
  extension,
}: Pick<FieldFilesValue, 'label' | 'extension'>) =>
  isNonEmptyString(extension) && !label.toLowerCase().endsWith(extension)
    ? `${label}${extension}`
    : label;

const isDocumentTile = (attachment: FieldFilesValue) => {
  const fileCategory = getFieldFilesValueCategory(attachment);

  return (
    isNonEmptyString(attachment.url) &&
    !attachment.isDeleted &&
    fileCategory !== FILE_CATEGORIES.IMAGE &&
    fileCategory !== FILE_CATEGORIES.VIDEO &&
    fileCategory !== FILE_CATEGORIES.AUDIO
  );
};

type ChatMessageAttachmentsProps = {
  files: FieldFilesValue[];
  isRightAligned: boolean;
};

export const ChatMessageAttachments = ({
  files,
  isRightAligned,
}: ChatMessageAttachmentsProps) => {
  const { openFilePreview } = useOpenFilePreview();
  const { gridImages, standaloneAttachments } =
    getChatMessageAttachmentGroups(files);

  return (
    <StyledAttachments isRightAligned={isRightAligned}>
      {isNonEmptyArray(gridImages) && (
        <ChatMessageImageGrid files={gridImages} />
      )}
      {isNonEmptyArray(standaloneAttachments) && (
        <StyledStandaloneAttachments isRightAligned={isRightAligned}>
          {standaloneAttachments.map((attachment) =>
            isDocumentTile(attachment) ? (
              <ChatAttachmentTile
                key={attachment.fileId}
                fileName={getAttachmentFileName(attachment)}
                url={attachment.url}
                previewCacheKey={attachment.fileId}
                onClick={() => openFilePreview(attachment)}
              />
            ) : (
              <ChatMessageAttachment
                key={attachment.fileId}
                file={attachment}
              />
            ),
          )}
        </StyledStandaloneAttachments>
      )}
    </StyledAttachments>
  );
};
