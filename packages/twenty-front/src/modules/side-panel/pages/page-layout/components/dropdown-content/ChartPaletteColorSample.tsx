import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledPaletteSample = styled.svg`
  display: block;
  flex-shrink: 0;
  height: calc(${themeCssVariables.icon.size.sm} * 1px);
  margin: calc(
    (${themeCssVariables.icon.size.md} - ${themeCssVariables.icon.size.sm}) *
      0.5px
  );
  width: calc(${themeCssVariables.icon.size.sm} * 1px);
`;

export const ChartPaletteColorSample = () => (
  <StyledPaletteSample aria-hidden="true" viewBox="0 0 14 14">
    <path
      d="M7 7Q4.1 3.77 7 0A7 7 0 0 1 13.66 4.84Q9.17 3.24 7 7Z"
      fill={themeCssVariables.tag.background.red}
    />
    <path
      d="M7 7Q9.17 3.24 13.66 4.84A7 7 0 0 1 11.11 12.66Q11.25 7.9 7 7Z"
      fill={themeCssVariables.tag.background.purple}
    />
    <path
      d="M7 7Q11.25 7.9 11.11 12.66A7 7 0 0 1 2.89 12.66Q7.45 11.32 7 7Z"
      fill={themeCssVariables.tag.background.blue}
    />
    <path
      d="M7 7Q7.45 11.32 2.89 12.66A7 7 0 0 1 0.34 4.84Q3.04 8.77 7 7Z"
      fill={themeCssVariables.tag.background.green}
    />
    <path
      d="M7 7Q3.04 8.77 0.34 4.84A7 7 0 0 1 7 0Q4.1 3.77 7 7Z"
      fill={themeCssVariables.tag.background.amber}
    />
    <g fill="none" strokeWidth={1}>
      <path
        d="M7 0.5A6.5 6.5 0 0 1 13.18 4.99"
        stroke={themeCssVariables.tag.text.red}
      />
      <path
        d="M13.18 4.99A6.5 6.5 0 0 1 10.82 12.26"
        stroke={themeCssVariables.tag.text.purple}
      />
      <path
        d="M10.82 12.26A6.5 6.5 0 0 1 3.18 12.26"
        stroke={themeCssVariables.tag.text.blue}
      />
      <path
        d="M3.18 12.26A6.5 6.5 0 0 1 0.82 4.99"
        stroke={themeCssVariables.tag.text.green}
      />
      <path
        d="M0.82 4.99A6.5 6.5 0 0 1 7 0.5"
        stroke={themeCssVariables.tag.text.amber}
      />
    </g>
  </StyledPaletteSample>
);
