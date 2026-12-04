import { styled } from '@linaria/react';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { getFileType } from '@/activities/files/utils/getFileType';
import { FileIcon } from '@/file/components/FileIcon';
import { getFileNameAndExtension } from '~/utils/file/getFileNameAndExtension';

const StyledCard = styled.button`
  align-items: center;
  background: ${themeCssVariables.background.primary};
  border: 1px solid ${themeCssVariables.border.color.medium};
  border-radius: ${themeCssVariables.border.radius.md};
  color: inherit;
  cursor: pointer;
  display: flex;
  font: inherit;
  gap: ${themeCssVariables.spacing[2]};
  max-width: 100%;
  padding: ${themeCssVariables.spacing[2]};
  text-align: left;
  width: calc(${themeCssVariables.spacing[30]} * 2);

  &:hover {
    background: ${themeCssVariables.background.secondary};
  }

  &:focus-visible {
    outline: 2px solid ${themeCssVariables.accent.accent9};
    outline-offset: -1px;
  }
`;

const StyledIconBox = styled.span`
  align-items: center;
  background: ${themeCssVariables.background.tertiary};
  border-radius: ${themeCssVariables.border.radius.sm};
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[10]};
  justify-content: center;
  width: ${themeCssVariables.spacing[10]};
`;

const StyledText = styled.span`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing['0.5']};
  min-width: 0;
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  min-width: 0;
`;

const StyledType = styled.span`
  color: ${themeCssVariables.font.color.tertiary};
  font-size: ${themeCssVariables.font.size.sm};
`;

type ChatAttachmentDocumentCardProps = {
  fileName: string;
  onClick: () => void;
};

export const ChatAttachmentDocumentCard = ({
  fileName,
  onClick,
}: ChatAttachmentDocumentCardProps) => {
  const fileType = getFileNameAndExtension(fileName)
    .extension.replace('.', '')
    .toUpperCase();

  return (
    <StyledCard type="button" aria-label={fileName} onClick={onClick}>
      <StyledIconBox>
        <FileIcon fileCategory={getFileType(fileName)} />
      </StyledIconBox>
      <StyledText>
        <StyledName>
          <OverflowingTextWithTooltip text={fileName} />
        </StyledName>
        <StyledType>{fileType}</StyledType>
      </StyledText>
    </StyledCard>
  );
};
