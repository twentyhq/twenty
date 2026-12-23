import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash, IconUpload } from 'twenty-ui/icon';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { themeCssVariables } from 'twenty-ui/theme';

import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

const StyledImagePreview = styled.div`
  display: flex;
  justify-content: center;
  padding: ${themeCssVariables.spacing[4]} ${themeCssVariables.spacing[2]};
`;

type AvatarFieldInputImagePanelProps = {
  imageUrl?: string | null;
  isUploading: boolean;
  onUploadClick: () => void;
  onRemoveClick: () => void;
};

export const AvatarFieldInputImagePanel = ({
  imageUrl,
  isUploading,
  onUploadClick,
  onRemoveClick,
}: AvatarFieldInputImagePanelProps) => {
  const { t } = useLingui();
  const hasImage = isNonEmptyString(imageUrl);
  const uploadLabel = hasImage ? t`Replace image` : t`Upload image`;

  return (
    <>
      {hasImage && (
        <>
          <StyledImagePreview>
            <Avatar
              src={getAbsoluteImageUrl(imageUrl)}
              imageProps={{ alt: t`Current image` }}
              size="xxl"
              shape="rounded-square"
            />
          </StyledImagePreview>
          <Dropdown.Separator />
        </>
      )}
      <Dropdown.Section>
        <Dropdown.ActionItem
          startIcon={<IconUpload />}
          closeOnClick={false}
          disabled={isUploading}
          onClick={onUploadClick}
        >
          {isUploading ? t`Uploading...` : uploadLabel}
        </Dropdown.ActionItem>
        {hasImage && (
          <Dropdown.ActionItem
            startIcon={<IconTrash />}
            onClick={onRemoveClick}
          >
            {t`Remove image`}
          </Dropdown.ActionItem>
        )}
      </Dropdown.Section>
    </>
  );
};
