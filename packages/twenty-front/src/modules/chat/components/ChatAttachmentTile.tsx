import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FILE_CATEGORIES } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconRefresh, IconX } from 'twenty-ui/icon';
import { Loader } from 'twenty-ui/primitives/feedback';
import { ButtonGroup } from 'twenty-ui/primitives/input';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { getFileType } from '@/activities/files/utils/getFileType';
import { useChatAttachmentDocumentPreview } from '@/chat/hooks/useChatAttachmentDocumentPreview';
import { getFileObjectUrl } from '@/chat/utils/getFileObjectUrl';
import { FileIcon } from '@/file/components/FileIcon';

const StyledRemoveButton = styled.div`
  opacity: 0;
  pointer-events: none;
  position: absolute;
  right: ${themeCssVariables.spacing[1]};
  top: ${themeCssVariables.spacing[1]};
  transition: opacity calc(${themeCssVariables.animation.duration.fast} * 1s)
    ease-in-out;

  @media (hover: none) {
    opacity: 1;
    pointer-events: auto;
  }
`;

const StyledTile = styled.div`
  background: ${themeCssVariables.background.secondary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[24]};
  overflow: hidden;
  position: relative;
  width: ${themeCssVariables.spacing[24]};

  &:hover ${StyledRemoveButton}, &:has(:focus-visible) ${StyledRemoveButton} {
    opacity: 1;
    pointer-events: auto;
  }

  &[data-upload-failed] {
    border-color: ${themeCssVariables.border.color.danger};
  }
`;

const StyledUploadFailed = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.danger};
  display: flex;
  flex-direction: column;
  font-size: ${themeCssVariables.font.size.xs};
  gap: ${themeCssVariables.spacing[1]};
  inset: 0;
  justify-content: center;
  pointer-events: none;
  position: absolute;

  & > * {
    pointer-events: auto;
  }
`;

const StyledOpenButton = styled.button`
  background: transparent;
  border: 0;
  color: inherit;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  font: inherit;
  height: 100%;
  padding: 0;
  text-align: left;
  width: 100%;

  &:disabled {
    cursor: default;
  }

  &[data-dimmed] {
    opacity: 0.4;
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: -2px;
  }
`;

const StyledMedia = styled.img`
  display: block;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  object-position: top;
  width: 100%;
`;

const StyledVideo = styled.video`
  display: block;
  height: 100%;
  min-height: 0;
  object-fit: cover;
  pointer-events: none;
  width: 100%;
`;

const StyledDocumentPreview = styled.div`
  background: ${themeCssVariables.background.primary};
  flex: 1;
  min-height: 0;
  overflow: hidden;
`;

const StyledTextPreview = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.xs};
  line-height: 1.4;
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

const StyledMediaUploadIndicator = styled(motion.span)`
  background: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.pill};
  bottom: ${themeCssVariables.spacing[1]};
  display: flex;
  padding: ${themeCssVariables.spacing[1]};
  position: absolute;
  right: ${themeCssVariables.spacing[1]};
`;

type ChatAttachmentTileProps = {
  fileName: string;
  localFile?: File;
  url?: string;
  isUploading?: boolean;
  hasUploadFailed?: boolean;
  onRetry?: () => void;
  onClick?: () => void;
  onRemove?: () => void;
};

export const ChatAttachmentTile = ({
  fileName,
  localFile,
  url,
  isUploading = false,
  hasUploadFailed = false,
  onRetry,
  onClick,
  onRemove,
}: ChatAttachmentTileProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const shouldReduceMotion = useReducedMotion();

  const fileCategory = getFileType(fileName);
  const isMedia =
    fileCategory === FILE_CATEGORIES.IMAGE ||
    fileCategory === FILE_CATEGORIES.VIDEO;
  const mediaUrl =
    isMedia && isDefined(localFile) ? getFileObjectUrl(localFile) : url;

  const documentPreview = useChatAttachmentDocumentPreview({
    fileName,
    localFile: isMedia ? undefined : localFile,
    url: isMedia ? undefined : url,
  });

  const uploadLoader = (
    <Loader role="status" aria-label={t`Uploading ${fileName}`} />
  );

  const renderMedia = () =>
    fileCategory === FILE_CATEGORIES.VIDEO ? (
      <StyledVideo src={mediaUrl} muted preload="metadata" />
    ) : (
      <StyledMedia src={mediaUrl} alt="" draggable={false} />
    );

  const renderDocumentPreview = () => {
    if (documentPreview?.type === 'pdf') {
      return (
        <StyledMedia src={documentPreview.imageUrl} alt="" draggable={false} />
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
    <StyledTile data-upload-failed={hasUploadFailed || undefined}>
      <StyledOpenButton
        type="button"
        aria-label={fileName}
        disabled={!isDefined(onClick)}
        onClick={onClick}
        data-dimmed={hasUploadFailed || undefined}
      >
        {isMedia && isDefined(mediaUrl) ? (
          renderMedia()
        ) : (
          <>
            <StyledDocumentPreview>
              {renderDocumentPreview()}
            </StyledDocumentPreview>
            <StyledFooter>
              <StyledFooterSlot>
                <FileIcon fileCategory={fileCategory} size="small" />
              </StyledFooterSlot>
              <OverflowingTextWithTooltip text={fileName} />
              {isUploading && (
                <StyledFooterSlot>{uploadLoader}</StyledFooterSlot>
              )}
            </StyledFooter>
          </>
        )}
      </StyledOpenButton>
      {isMedia && (
        <AnimatePresence initial={false}>
          {isUploading && (
            <StyledMediaUploadIndicator
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: shouldReduceMotion
                  ? 0
                  : theme.animation.duration.fast,
              }}
            >
              {uploadLoader}
            </StyledMediaUploadIndicator>
          )}
        </AnimatePresence>
      )}
      {hasUploadFailed && (
        <StyledUploadFailed>
          {isDefined(onRetry) && (
            <ButtonGroup aria-label={fileName} framed attached={false}>
              <LightIconButton
                size="xs"
                aria-label={t`Retry uploading ${fileName}`}
                onClick={onRetry}
              >
                <IconRefresh />
              </LightIconButton>
            </ButtonGroup>
          )}
          <span>{t`Upload failed`}</span>
        </StyledUploadFailed>
      )}
      {isDefined(onRemove) && (
        <StyledRemoveButton>
          <ButtonGroup aria-label={fileName} framed attached={false}>
            <LightIconButton
              size="xs"
              aria-label={t`Remove ${fileName}`}
              onClick={onRemove}
            >
              <IconX />
            </LightIconButton>
          </ButtonGroup>
        </StyledRemoveButton>
      )}
    </StyledTile>
  );
};
