import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[6]};
`;

const StyledBar = styled.div<{ width: number }>`
  background: ${themeCssVariables.background.transparent.light};
  border-radius: ${themeCssVariables.border.radius.sm};
  height: ${themeCssVariables.spacing[2]};
  width: ${({ width }) => width}px;
`;

type SettingsValidationRulePreviewPlaceholderBarsProps = {
  widths: readonly number[];
};

export const SettingsValidationRulePreviewPlaceholderBars = ({
  widths,
}: SettingsValidationRulePreviewPlaceholderBarsProps) => (
  <StyledRow>
    {widths.map((width, index) => (
      <StyledBar key={index} width={width} />
    ))}
  </StyledRow>
);
