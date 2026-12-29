import { styled } from '@linaria/react';
import { IconCheck } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledLine = styled.div`
  align-items: center;
  color: ${themeCssVariables.color.green11};
  display: flex;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[1]};

  // The tooltip stays dark in both themes, so its green is lightened
  &[data-in-tooltip='true'] {
    color: color-mix(
      in srgb,
      ${themeCssVariables.color.green9} 50%,
      ${themeCssVariables.tooltip.color}
    );
  }
`;

const StyledIcon = styled.div`
  display: flex;
  flex-shrink: 0;
`;

type ApplicationPlanInclusionLineProps = {
  label: string;
  isInTooltip?: boolean;
};

export const ApplicationPlanInclusionLine = ({
  label,
  isInTooltip = false,
}: ApplicationPlanInclusionLineProps) => {
  const theme = useTheme();

  return (
    <StyledLine data-in-tooltip={isInTooltip}>
      <StyledIcon>
        <IconCheck size={theme.icon.size.sm} aria-hidden />
      </StyledIcon>
      <span>{label}</span>
    </StyledLine>
  );
};
