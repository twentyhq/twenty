import { styled } from '@linaria/react';
import { type MotionValue } from 'framer-motion';

import { LayoutCustomizationBarGutters } from '@/layout-customization/components/LayoutCustomizationBarGutters';
import { LayoutCustomizationBarLiquidFilter } from '@/layout-customization/components/LayoutCustomizationBarLiquidFilter';
import { LayoutCustomizationBarNotch } from '@/layout-customization/components/LayoutCustomizationBarNotch';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarLiquidFilterId';
import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

const StyledShapeLayer = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;

  &[data-liquid] {
    filter: url(#${LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID});
  }
`;

type LayoutCustomizationBarShapeProps = {
  offsetX: MotionValue<number>;
  offsetY: MotionValue<number>;
  barSize: LayoutCustomizationBarDimensions;
  maxOffset: { x: number; y: number };
  dockedEdges: LayoutCustomizationBarEdge[];
  isLiquid: boolean;
};

export const LayoutCustomizationBarShape = ({
  offsetX,
  offsetY,
  barSize,
  maxOffset,
  dockedEdges,
  isLiquid,
}: LayoutCustomizationBarShapeProps) => (
  <>
    <LayoutCustomizationBarLiquidFilter />
    <StyledShapeLayer data-liquid={isLiquid || undefined}>
      <LayoutCustomizationBarGutters />
      <LayoutCustomizationBarNotch
        offsetX={offsetX}
        offsetY={offsetY}
        barSize={barSize}
        maxOffset={maxOffset}
        dockedEdges={dockedEdges}
        isMoving={isLiquid}
      />
    </StyledShapeLayer>
  </>
);
