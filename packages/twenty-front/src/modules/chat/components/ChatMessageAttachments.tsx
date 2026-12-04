import { styled } from '@linaria/react';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatAttachmentDocumentCard } from '@/chat/components/ChatAttachmentDocumentCard';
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

const StyledDocumentCards = styled.div<{ isRightAligned: boolean }>`
  align-items: ${({ isRightAligned }) =>
    isRightAligned ? 'flex-end' : 'flex-start'};
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

const getAttachmentFileName = ({
  label,
  extension,
}: Pick<FieldFilesValue, 'label' | 'extension'>) =>
  isNonEmptyString(extension) && !label.toLowerCase().endsWith(extension)
    ? `${label}${extension}`
    : label;

const isAvailableAttachment = ({
  url,
  isDeleted,
}: Pick<FieldFilesValue, 'url' | 'isDeleted'>) =>
  isNonEmptyString(url) && !isDeleted;

const isDocumentAttachment = (attachment: FieldFilesValue) => {
  const fileCategory = getFieldFilesValueCategory(attachment);

  return (
    isAvailableAttachment(attachment) &&
    fileCategory !== FILE_CATEGORIES.IMAGE &&
    fileCategory !== FILE_CATEGORIES.VIDEO &&
    fileCategory !== FILE_CATEGORIES.AUDIO
  );
};

const isImageOrVideoAttachment = (attachment: FieldFilesValue) => {
  const fileCategory = getFieldFilesValueCategory(attachment);

  return (
    isAvailableAttachment(attachment) &&
    (fileCategory === FILE_CATEGORIES.IMAGE ||
      fileCategory === FILE_CATEGORIES.VIDEO)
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
  const documents = files.filter(isDocumentAttachment);
  const media = files.filter((file) => !documents.includes(file));
  const hasDocuments = isNonEmptyArray(documents);
  const { gridImages, standaloneAttachments } = hasDocuments
    ? { gridImages: [], standaloneAttachments: media }
    : getChatMessageAttachmentGroups(media);

  return (
    <StyledAttachments isRightAligned={isRightAligned}>
      {isNonEmptyArray(gridImages) && (
        <ChatMessageImageGrid files={gridImages} />
      )}
      {isNonEmptyArray(standaloneAttachments) && (
        <StyledStandaloneAttachments isRightAligned={isRightAligned}>
          {standaloneAttachments.map((attachment) =>
            hasDocuments && isImageOrVideoAttachment(attachment) ? (
              <ChatAttachmentTile
                key={attachment.fileId}
                fileName={getAttachmentFileName(attachment)}
                url={attachment.url}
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
      {hasDocuments && (
        <StyledDocumentCards isRightAligned={isRightAligned}>
          {documents.map((documentAttachment) => (
            <ChatAttachmentDocumentCard
              key={documentAttachment.fileId}
              fileName={getAttachmentFileName(documentAttachment)}
              onClick={() => openFilePreview(documentAttachment)}
            />
          ))}
        </StyledDocumentCards>
      )}
    </StyledAttachments>
  );
};
