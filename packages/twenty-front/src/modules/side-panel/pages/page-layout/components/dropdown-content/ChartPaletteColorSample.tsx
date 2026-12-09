import { CHART_SETTINGS_PALETTE_COLOR_GROUP_COUNT } from '@/side-panel/pages/page-layout/constants/ChartSettingsPaletteColorGroupCount';
import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';
import { useChartColors } from 'twenty-ui/utilities';

const StyledPaletteSample = styled.div<{ gradient: string }>`
  background: ${({ gradient }) => gradient};
  border-radius: 50%;
  corner-shape: round;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.sm} * 1px);
  width: calc(${themeCssVariables.icon.size.sm} * 1px);
`;

export const ChartPaletteColorSample = () => {
  const paletteColors = useChartColors({
    count: CHART_SETTINGS_PALETTE_COLOR_GROUP_COUNT,
  });
  const slicePercentage = 100 / paletteColors.length;
  const slices = paletteColors.map(
    ({ value }, index) =>
      `${value} ${index * slicePercentage}% ${(index + 1) * slicePercentage}%`,
  );

  return (
    <StyledPaletteSample
      aria-hidden="true"
      gradient={`conic-gradient(${slices.join(', ')})`}
    />
  );
};
