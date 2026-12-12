import { styled } from '@linaria/react';
import { useInView } from 'react-intersection-observer';
import { type AttachmentFileCategory } from '@/activities/files/types/AttachmentFileCategory';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { ChatAttachmentTileFooter } from '@/chat/components/ChatAttachmentTileFooter';
import { useChatAttachmentDocumentPreview } from '@/chat/hooks/useChatAttachmentDocumentPreview';
import { FileIcon } from '@/file/components/FileIcon';

const StyledPreview = styled.div`
  background: ${themeCssVariables.background.primary};
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;

const StyledPdfPreview = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  object-position: top;
  width: 100%;
`;

const StyledTextPreview = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  line-height: ${themeCssVariables.text.lineHeight.lg};
  overflow-wrap: anywhere;
  padding: ${themeCssVariables.spacing[2]};
  white-space: pre-wrap;
`;

const StyledIconPreview = styled.div`
  align-items: center;
  display: flex;
  height: 100%;
  justify-content: center;
`;

type ChatAttachmentTileDocumentProps = {
  fileName: string;
  fileCategory: AttachmentFileCategory;
  file?: File;
  url?: string;
  previewCacheKey?: string;
  isUploading: boolean;
};

export const ChatAttachmentTileDocument = ({
  fileName,
  fileCategory,
  file,
  url,
  previewCacheKey,
  isUploading,
}: ChatAttachmentTileDocumentProps) => {
  const { ref, inView } = useInView({
    triggerOnce: true,
    rootMargin: '200px',
    fallbackInView: true,
  });
  const documentPreview = useChatAttachmentDocumentPreview({
    fileName,
    file,
    url,
    cacheKey: previewCacheKey,
    shouldLoad: inView,
  });
  const hasPreview = isDefined(documentPreview);

  const renderPreview = () => {
    if (documentPreview?.type === 'pdf') {
      return (
        <StyledPdfPreview
          src={documentPreview.imageUrl}
          alt=""
          draggable={false}
        />
      );
    }

    if (documentPreview?.type === 'text') {
      return <StyledTextPreview>{documentPreview.text}</StyledTextPreview>;
    }

    return (
      <StyledIconPreview>
        <FileIcon fileCategory={fileCategory} />
      </StyledIconPreview>
    );
  };

  return (
    <>
      <StyledPreview ref={ref}>{renderPreview()}</StyledPreview>
      <ChatAttachmentTileFooter
        fileName={fileName}
        fileCategory={fileCategory}
        isUploading={isUploading}
        shouldShowIcon={hasPreview}
      />
    </>
  );
};
