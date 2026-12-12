import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { FILE_CATEGORIES } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconX } from 'twenty-ui/icon';
import { ButtonGroup } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { getFileType } from '@/activities/files/utils/getFileType';
import { ChatAttachmentTileDocument } from '@/chat/components/ChatAttachmentTileDocument';
import { ChatAttachmentTileFooter } from '@/chat/components/ChatAttachmentTileFooter';
import { ChatAttachmentTileMediaUploadIndicator } from '@/chat/components/ChatAttachmentTileMediaUploadIndicator';
import { ChatAttachmentTileUploadFailed } from '@/chat/components/ChatAttachmentTileUploadFailed';
import { useFileObjectUrl } from '@/chat/hooks/useFileObjectUrl';
import { useStableMediaUrl } from '@/chat/hooks/useStableMediaUrl';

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

const StyledImage = styled.img`
  display: block;
  height: 100%;
  object-fit: cover;
  width: 100%;
`;

const StyledVideo = styled.video`
  display: block;
  flex: 1;
  min-height: 0;
  object-fit: cover;
  pointer-events: none;
  width: 100%;
`;

type ChatAttachmentTileProps = {
  fileName: string;
  file?: File;
  url?: string;
  previewCacheKey?: string;
  isUploading?: boolean;
  hasUploadFailed?: boolean;
  onRetry?: () => void;
  onClick?: () => void;
  onRemove?: () => void;
};

export const ChatAttachmentTile = ({
  fileName,
  file,
  url,
  previewCacheKey,
  isUploading = false,
  hasUploadFailed = false,
  onRetry,
  onClick,
  onRemove,
}: ChatAttachmentTileProps) => {
  const { t } = useLingui();

  const fileCategory = getFileType(fileName);
  const isVideo = fileCategory === FILE_CATEGORIES.VIDEO;
  const isMedia = fileCategory === FILE_CATEGORIES.IMAGE || isVideo;
  const fileObjectUrl = useFileObjectUrl(isMedia ? file : undefined);
  const { mediaUrl, hasMediaFailedToLoad, handleMediaError } =
    useStableMediaUrl(isDefined(file) ? fileObjectUrl : url);
  const shouldShowMedia =
    isMedia && (isDefined(file) || isDefined(url)) && !hasMediaFailedToLoad;

  return (
    <StyledTile data-upload-failed={hasUploadFailed || undefined}>
      <StyledOpenButton
        type="button"
        aria-label={fileName}
        disabled={!isDefined(onClick)}
        onClick={onClick}
        data-dimmed={hasUploadFailed || undefined}
      >
        {shouldShowMedia && isDefined(mediaUrl) && isVideo && (
          <>
            <StyledVideo
              src={`${mediaUrl}#t=0.1`}
              muted
              preload="metadata"
              onError={handleMediaError}
            />
            <ChatAttachmentTileFooter
              fileName={fileName}
              fileCategory={fileCategory}
              isUploading={isUploading}
              shouldShowIcon
            />
          </>
        )}
        {shouldShowMedia && isDefined(mediaUrl) && !isVideo && (
          <StyledImage
            src={mediaUrl}
            alt=""
            loading="lazy"
            draggable={false}
            onError={handleMediaError}
          />
        )}
        {!shouldShowMedia && (
          <ChatAttachmentTileDocument
            fileName={fileName}
            fileCategory={fileCategory}
            file={file}
            url={url}
            previewCacheKey={previewCacheKey}
            isUploading={isUploading}
          />
        )}
      </StyledOpenButton>
      {shouldShowMedia && !isVideo && (
        <ChatAttachmentTileMediaUploadIndicator
          fileName={fileName}
          isUploading={isUploading}
        />
      )}
      {hasUploadFailed && (
        <ChatAttachmentTileUploadFailed fileName={fileName} onRetry={onRetry} />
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
