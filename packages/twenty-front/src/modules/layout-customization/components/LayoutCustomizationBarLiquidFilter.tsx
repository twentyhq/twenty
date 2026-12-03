import { styled } from '@linaria/react';

import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_BLUR } from '@/layout-customization/constants/LayoutCustomizationBarLiquidBlur';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarLiquidFilterId';

const StyledLiquidFilterDefinitions = styled.svg`
  height: 0;
  position: absolute;
  width: 0;
`;

export const LayoutCustomizationBarLiquidFilter = () => (
  <StyledLiquidFilterDefinitions aria-hidden>
    <defs>
      <filter
        id={LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID}
        colorInterpolationFilters="sRGB"
      >
        <feGaussianBlur
          in="SourceGraphic"
          stdDeviation={LAYOUT_CUSTOMIZATION_BAR_LIQUID_BLUR}
        />
        <feColorMatrix
          mode="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 60 -30"
          result="liquid"
        />
        <feComposite in="SourceGraphic" in2="liquid" operator="over" />
      </filter>
    </defs>
  </StyledLiquidFilterDefinitions>
);
