import { styled } from '@linaria/react';
import { type MotionStyle, type MotionValue, motion } from 'framer-motion';
import { themeCssVariables } from 'twenty-ui/theme';

import { LAYOUT_CUSTOMIZATION_BAR_EDGES } from '@/layout-customization/constants/LayoutCustomizationBarEdges';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_BLUR } from '@/layout-customization/constants/LayoutCustomizationBarLiquidBlur';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarLiquidFilterId';
import { useLayoutCustomizationBarCornerRoundness } from '@/layout-customization/hooks/useLayoutCustomizationBarCornerRoundness';
import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

const StyledLiquidFilterDefinitions = styled.svg`
  height: 0;
  position: absolute;
  width: 0;
`;

const StyledShapeLayer = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;

  &[data-liquid] {
    filter: url(#${LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID});
  }
`;

const StyledGutter = styled.div`
  background: ${themeCssVariables.color.blue};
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

const StyledShape = styled(motion.div)`
  --layout-customization-bar-radius: calc(
    ${themeCssVariables.border.radius.md} + ${themeCssVariables.spacing['1.5']}
  );
  --layout-customization-fillet: ${themeCssVariables.spacing['1.5']};
  --layout-customization-fillet-outside: calc(
    -1 * var(--layout-customization-fillet)
  );

  background: ${themeCssVariables.color.blue};
  border-bottom-left-radius: calc(
    var(--layout-customization-bar-radius) *
      var(--layout-customization-bar-bottom-left-roundness, 1)
  );
  border-bottom-right-radius: calc(
    var(--layout-customization-bar-radius) *
      var(--layout-customization-bar-bottom-right-roundness, 1)
  );
  border-top-left-radius: calc(
    var(--layout-customization-bar-radius) *
      var(--layout-customization-bar-top-left-roundness, 1)
  );
  border-top-right-radius: calc(
    var(--layout-customization-bar-radius) *
      var(--layout-customization-bar-top-right-roundness, 1)
  );
  left: var(--layout-customization-gutter);
  position: absolute;
  top: var(--layout-customization-gutter);

  &[data-docked-edges]::before,
  &[data-docked-edges]::after {
    background: radial-gradient(
      circle at var(--layout-customization-fillet-center),
      transparent calc(var(--layout-customization-fillet) - 0.5px),
      ${themeCssVariables.color.blue} var(--layout-customization-fillet)
    );
    content: '';
    height: var(--layout-customization-fillet);
    position: absolute;
    width: var(--layout-customization-fillet);
  }

  &[data-docked-edges='top']::before,
  &[data-docked-edges~='top'][data-docked-edges~='right']::before {
    --layout-customization-fillet-center: 0 100%;
    left: var(--layout-customization-fillet-outside);
    top: 0;
  }

  &[data-docked-edges='top']::after,
  &[data-docked-edges~='top'][data-docked-edges~='left']::before {
    --layout-customization-fillet-center: 100% 100%;
    right: var(--layout-customization-fillet-outside);
    top: 0;
  }

  &[data-docked-edges='bottom']::before,
  &[data-docked-edges~='bottom'][data-docked-edges~='right']::before {
    --layout-customization-fillet-center: 0 0;
    bottom: 0;
    left: var(--layout-customization-fillet-outside);
  }

  &[data-docked-edges='bottom']::after,
  &[data-docked-edges~='bottom'][data-docked-edges~='left']::before {
    --layout-customization-fillet-center: 100% 0;
    bottom: 0;
    right: var(--layout-customization-fillet-outside);
  }

  &[data-docked-edges='left']::before,
  &[data-docked-edges~='bottom'][data-docked-edges~='left']::after {
    --layout-customization-fillet-center: 100% 0;
    left: 0;
    top: var(--layout-customization-fillet-outside);
  }

  &[data-docked-edges='left']::after,
  &[data-docked-edges~='top'][data-docked-edges~='left']::after {
    --layout-customization-fillet-center: 100% 100%;
    bottom: var(--layout-customization-fillet-outside);
    left: 0;
  }

  &[data-docked-edges='right']::before,
  &[data-docked-edges~='bottom'][data-docked-edges~='right']::after {
    --layout-customization-fillet-center: 0 0;
    right: 0;
    top: var(--layout-customization-fillet-outside);
  }

  &[data-docked-edges='right']::after,
  &[data-docked-edges~='top'][data-docked-edges~='right']::after {
    --layout-customization-fillet-center: 0 100%;
    bottom: var(--layout-customization-fillet-outside);
    right: 0;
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
}: LayoutCustomizationBarShapeProps) => {
  const cornerParams = { offsetX, offsetY, maxOffset };
  const topLeftRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerParams,
    corner: 'topLeft',
  });
  const topRightRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerParams,
    corner: 'topRight',
  });
  const bottomRightRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerParams,
    corner: 'bottomRight',
  });
  const bottomLeftRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerParams,
    corner: 'bottomLeft',
  });

  const shapeStyle = {
    x: offsetX,
    y: offsetY,
    width: barSize.width,
    height: barSize.height,
    '--layout-customization-bar-top-left-roundness': topLeftRoundness,
    '--layout-customization-bar-top-right-roundness': topRightRoundness,
    '--layout-customization-bar-bottom-right-roundness': bottomRightRoundness,
    '--layout-customization-bar-bottom-left-roundness': bottomLeftRoundness,
  } as MotionStyle;

  return (
    <>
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
      <StyledShapeLayer data-liquid={isLiquid || undefined}>
        {LAYOUT_CUSTOMIZATION_BAR_EDGES.map((edge) => (
          <StyledGutter key={edge} data-edge={edge} />
        ))}
        <StyledShape
          style={shapeStyle}
          data-docked-edges={dockedEdges.join(' ') || undefined}
        />
      </StyledShapeLayer>
    </>
  );
};
