import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ErrorCode, useDropzone } from 'react-dropzone';
import { CORE_PICTURE_MIME_TYPES } from 'twenty-shared/constants';
import { useToast } from 'twenty-ui/components/feedback';
import { IconTrash, IconUpload } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledContainer = styled.div`
  padding: ${themeCssVariables.spacing[2]};
`;

const StyledDropZone = styled.div<{ isDragActive: boolean }>`
  align-items: center;
  background: ${({ isDragActive }) =>
    isDragActive
      ? themeCssVariables.accent.quaternary
      : themeCssVariables.background.secondary};
  border: 1px dashed
    ${({ isDragActive }) =>
      isDragActive
        ? themeCssVariables.accent.accent7
        : themeCssVariables.border.color.strong};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
  min-height: ${themeCssVariables.spacing[32]};
  padding: ${themeCssVariables.spacing[4]};
  text-align: center;
`;

const StyledUploadIcon = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  display: flex;
`;

const StyledTexts = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[1]};
`;

const StyledTitle = styled.div`
  color: ${themeCssVariables.font.color.primary};
  font-weight: ${themeCssVariables.font.weight.medium};
`;

const StyledDescription = styled.div`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

const StyledActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
  justify-content: center;
`;

const ACCEPTED_IMAGE_TYPES = Object.fromEntries(
  CORE_PICTURE_MIME_TYPES.map((mimeType) => [mimeType, []]),
);

type AvatarFieldInputInlineImageProps = {
  imageUrl?: string | null;
  isUploading: boolean;
  onImageDrop: (droppedFiles: File[]) => void;
  onUploadClick: () => void;
  onRemoveClick: () => void;
};

export const AvatarFieldInputInlineImage = ({
  imageUrl,
  isUploading,
  onImageDrop,
  onUploadClick,
  onRemoveClick,
}: AvatarFieldInputInlineImageProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { enqueueToast } = useToast();

  const hasImage = isNonEmptyString(imageUrl);
  const uploadLabel = hasImage ? t`Replace image` : t`Upload image`;

  const { getRootProps, isDragActive } = useDropzone({
    noClick: true,
    noKeyboard: true,
    multiple: false,
    accept: ACCEPTED_IMAGE_TYPES,
    disabled: isUploading,
    onDropAccepted: onImageDrop,
    onDropRejected: (fileRejections) => {
      const hasTooManyFiles = fileRejections.some(({ errors }) =>
        errors.some(({ code }) => code === ErrorCode.TooManyFiles),
      );

      enqueueToast({
        status: 'error',
        children: hasTooManyFiles
          ? t`Only one image can be used as an avatar`
          : t`Unsupported image format`,
      });
    },
  });

  return (
    <StyledContainer>
      <StyledDropZone
        // oxlint-disable-next-line react/jsx-props-no-spreading
        {...getRootProps()}
        isDragActive={isDragActive}
      >
        {hasImage ? (
          <Avatar
            src={getAbsoluteImageUrl(imageUrl)}
            imageProps={{ alt: t`Current image` }}
            size="xl"
            shape="circle"
          />
        ) : (
          <StyledUploadIcon>
            <IconUpload
              size={theme.icon.size.lg}
              stroke={theme.icon.stroke.sm}
              aria-hidden
            />
          </StyledUploadIcon>
        )}
        <StyledTexts>
          <StyledTitle>{t`Drop an image here`}</StyledTitle>
          <StyledDescription>{t`or pick one from your computer`}</StyledDescription>
        </StyledTexts>
        <StyledActions>
          <Button
            variant="outline"
            size="sm"
            startIcon={<IconUpload />}
            disabled={isUploading}
            onClick={onUploadClick}
          >
            {isUploading ? t`Uploading...` : uploadLabel}
          </Button>
          {hasImage && (
            <Button
              variant="ghost"
              size="sm"
              startIcon={<IconTrash />}
              onClick={onRemoveClick}
            >{t`Remove image`}</Button>
          )}
        </StyledActions>
      </StyledDropZone>
    </StyledContainer>
  );
};
