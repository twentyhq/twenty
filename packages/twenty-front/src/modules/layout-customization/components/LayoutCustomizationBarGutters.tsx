import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

import { LAYOUT_CUSTOMIZATION_BAR_EDGES } from '@/layout-customization/constants/LayoutCustomizationBarEdges';

const StyledGutter = styled.div`
  background: ${themeCssVariables.accent.accent9};
  inset: calc(-1 * ${themeCssVariables.spacing[12]});
  position: absolute;

  &[data-edge='top'] {
    bottom: calc(100% - var(--layout-customization-gutter));
  }

  &[data-edge='bottom'] {
    top: calc(100% - var(--layout-customization-gutter));
  }

  &[data-edge='left'] {
    right: calc(100% - var(--layout-customization-gutter));
  }

  &[data-edge='right'] {
    left: calc(100% - var(--layout-customization-gutter));
  }
`;

export const LayoutCustomizationBarGutters = () => (
  <>
    {LAYOUT_CUSTOMIZATION_BAR_EDGES.map((edge) => (
      <StyledGutter key={edge} data-edge={edge} />
    ))}
  </>
);
