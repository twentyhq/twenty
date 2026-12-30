import { styled } from '@linaria/react';
import { isNonEmptyString } from '@sniptt/guards';
import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { SUGGESTION_PREVIEW_WIDTH } from '@/ui/suggestion/constants/SuggestionPreviewWidth';

const StyledCard = styled.div`
  background: ${themeCssVariables.background.primary};
  border-radius: ${themeCssVariables.border.radius.md};
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  width: ${SUGGESTION_PREVIEW_WIDTH}px;
`;

const StyledHeader = styled.div`
  align-items: center;
  border-bottom: 1px solid ${themeCssVariables.border.color.light};
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.primary};
  display: flex;
  font-size: ${themeCssVariables.font.size.md};
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  height: 40px;
  padding: 0 ${themeCssVariables.spacing[3]};
`;

const StyledTitleText = styled.div`
  flex-shrink: 0;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-weight: ${themeCssVariables.font.weight.regular};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledDescription = styled.div`
  color: ${themeCssVariables.font.color.secondary};
  font-size: ${themeCssVariables.font.size.md};
  line-height: 1.5;
  max-height: calc(50dvh / var(--t-zoom, 1));
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[3]};
  white-space: pre-wrap;
`;

type SuggestionPreviewCardProps = {
  icon: string;
  label: string;
  name: string;
  description: string | null;
};

export const SuggestionPreviewCard = ({
  icon,
  label,
  name,
  description,
}: SuggestionPreviewCardProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();
  const Icon = getIcon(icon);

  return (
    <StyledCard>
      <StyledHeader>
        <Icon size={theme.icon.size.md} stroke={theme.icon.stroke.sm} />
        <StyledTitleText>{label}</StyledTitleText>
        <StyledName>{name}</StyledName>
      </StyledHeader>
      {isNonEmptyString(description) && (
        <StyledDescription>{description}</StyledDescription>
      )}
    </StyledCard>
  );
};
