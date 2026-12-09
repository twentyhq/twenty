import { getPinwheelSegments } from '@/side-panel/pages/page-layout/utils/getPinwheelSegments';
import { styled } from '@linaria/react';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';

const MULTICOLOR_SAMPLE_COLOR_NAMES: ThemeColor[] = [
  'red',
  'purple',
  'blue',
  'green',
  'amber',
];

const MULTICOLOR_SAMPLE_SEGMENTS = getPinwheelSegments({
  count: MULTICOLOR_SAMPLE_COLOR_NAMES.length,
});

const StyledMulticolorSample = styled.svg`
  display: block;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.sm} * 1px);
  width: calc(${themeCssVariables.icon.size.sm} * 1px);
`;

export const MulticolorSample = () => (
  <StyledMulticolorSample aria-hidden="true" viewBox="0 0 14 14">
    {MULTICOLOR_SAMPLE_COLOR_NAMES.map((colorName, index) => (
      <path
        key={colorName}
        d={MULTICOLOR_SAMPLE_SEGMENTS[index].bladePath}
        fill={themeCssVariables.tag.background[colorName]}
      />
    ))}
    <g fill="none" strokeWidth={1}>
      {MULTICOLOR_SAMPLE_COLOR_NAMES.map((colorName, index) => (
        <path
          key={colorName}
          d={MULTICOLOR_SAMPLE_SEGMENTS[index].ringPath}
          stroke={themeCssVariables.tag.text[colorName]}
        />
      ))}
    </g>
  </StyledMulticolorSample>
);
