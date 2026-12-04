import { styled } from '@linaria/react';
import { useInView } from 'react-intersection-observer';
import { useLingui } from '@lingui/react/macro';
import { type AttachmentFileCategory } from '@/activities/files/types/AttachmentFileCategory';
import { Loader } from 'twenty-ui/primitives/feedback';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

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

const StyledFooter = styled.div`
  align-items: center;
  background: ${themeCssVariables.background.secondary};
  border-top: 1px solid ${themeCssVariables.border.color.medium};
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  flex-shrink: 0;
  font-size: ${themeCssVariables.font.size.xs};
  gap: ${themeCssVariables.spacing[1]};
  min-width: 0;
  padding: ${themeCssVariables.spacing[1]} ${themeCssVariables.spacing[2]};
`;

const StyledFooterSlot = styled.span`
  display: flex;
  flex-shrink: 0;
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
  const { t } = useLingui();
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
      <StyledFooter>
        <StyledFooterSlot>
          <FileIcon fileCategory={fileCategory} size="small" />
        </StyledFooterSlot>
        <OverflowingTextWithTooltip text={fileName} />
        {isUploading && (
          <StyledFooterSlot>
            <Loader role="status" aria-label={t`Uploading ${fileName}`} />
          </StyledFooterSlot>
        )}
      </StyledFooter>
    </>
  );
};
