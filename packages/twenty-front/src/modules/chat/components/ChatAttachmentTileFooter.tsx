import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Loader } from 'twenty-ui/primitives/feedback';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { type AttachmentFileCategory } from '@/activities/files/types/AttachmentFileCategory';
import { FileIcon } from '@/file/components/FileIcon';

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

type ChatAttachmentTileFooterProps = {
  fileName: string;
  fileCategory: AttachmentFileCategory;
  isUploading: boolean;
  shouldShowIcon: boolean;
};

export const ChatAttachmentTileFooter = ({
  fileName,
  fileCategory,
  isUploading,
  shouldShowIcon,
}: ChatAttachmentTileFooterProps) => {
  const { t } = useLingui();

  return (
    <StyledFooter>
      {shouldShowIcon && (
        <StyledFooterSlot>
          <FileIcon fileCategory={fileCategory} size="small" />
        </StyledFooterSlot>
      )}
      <OverflowingTextWithTooltip text={fileName} />
      {isUploading && (
        <StyledFooterSlot>
          <Loader role="status" aria-label={t`Uploading ${fileName}`} />
        </StyledFooterSlot>
      )}
    </StyledFooter>
  );
};
