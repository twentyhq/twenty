import { CHART_SETTINGS_PALETTE_COLOR_GROUP_COUNT } from '@/side-panel/pages/page-layout/constants/ChartSettingsPaletteColorGroupCount';
import { styled } from '@linaria/react';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { useChartColors } from 'twenty-ui/utilities';
import { Dropdown } from 'twenty-ui/components/navigation';
import { themeCssVariables, type ThemeColor } from 'twenty-ui/theme';

type ChartColorGradientOptionProps = {
  colorOption: {
    id: string;
    name: string;
    colorName: ThemeColor;
  };
};

const StyledColorSamplesContainer = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[0.5]};
`;

export const ChartColorGradientOption = ({
  colorOption,
}: ChartColorGradientOptionProps) => {
  const { colorName } = colorOption;

  const shades = useChartColors({
    count: CHART_SETTINGS_PALETTE_COLOR_GROUP_COUNT,
    color: colorName,
  }).toReversed();

  const colorSamples = (
    <StyledColorSamplesContainer>
      {shades.map(({ value }, index) => (
        <ColorSample key={index} colorName={colorName} color={value} />
      ))}
    </StyledColorSamplesContainer>
  );

  return (
    <Dropdown.OptionItem
      value={colorOption.id}
      description={colorSamples}
      descriptionPlacement="end"
    >
      {colorOption.name}
    </Dropdown.OptionItem>
  );
};
