import { styled } from '@linaria/react';
import { type MotionStyle, type MotionValue, motion } from 'framer-motion';
import { type CSSProperties } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

import { LAYOUT_CUSTOMIZATION_BAR_EDGES } from '@/layout-customization/constants/LayoutCustomizationBarEdges';
import { LAYOUT_CUSTOMIZATION_BAR_FILLET_PLACEMENTS } from '@/layout-customization/constants/LayoutCustomizationBarFilletPlacements';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_BLUR } from '@/layout-customization/constants/LayoutCustomizationBarLiquidBlur';
import { LAYOUT_CUSTOMIZATION_BAR_LIQUID_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarLiquidFilterId';
import { useLayoutCustomizationBarCornerRoundness } from '@/layout-customization/hooks/useLayoutCustomizationBarCornerRoundness';
import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarFillets } from '@/layout-customization/utils/getLayoutCustomizationBarFillets';
import { getLayoutCustomizationBarMaxOffset } from '@/layout-customization/utils/getLayoutCustomizationBarMaxOffset';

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
`;

const StyledFillet = styled.div`
  --layout-customization-fillet: ${themeCssVariables.spacing['1.5']};

  background: radial-gradient(
    circle at var(--layout-customization-fillet-center),
    transparent calc(var(--layout-customization-fillet) - 0.5px),
    ${themeCssVariables.color.blue} var(--layout-customization-fillet)
  );
  height: var(--layout-customization-fillet);
  position: absolute;
  width: var(--layout-customization-fillet);
`;

type LayoutCustomizationBarShapeProps = {
  offsetX: MotionValue<number>;
  offsetY: MotionValue<number>;
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
  dockedEdges: LayoutCustomizationBarEdge[];
  isLiquid: boolean;
};

export const LayoutCustomizationBarShape = ({
  offsetX,
  offsetY,
  barSize,
  viewportSize,
  gutter,
  dockedEdges,
  isLiquid,
}: LayoutCustomizationBarShapeProps) => {
  const maxOffset = getLayoutCustomizationBarMaxOffset({
    barSize,
    viewportSize,
    gutter,
  });

  const cornerArgs = { offsetX, offsetY, maxOffset };
  const topLeftRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerArgs,
    corner: 'topLeft',
  });
  const topRightRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerArgs,
    corner: 'topRight',
  });
  const bottomRightRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerArgs,
    corner: 'bottomRight',
  });
  const bottomLeftRoundness = useLayoutCustomizationBarCornerRoundness({
    ...cornerArgs,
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
        <StyledShape style={shapeStyle}>
          {getLayoutCustomizationBarFillets(dockedEdges).map(
            ({ edge, side }) => {
              const placement =
                LAYOUT_CUSTOMIZATION_BAR_FILLET_PLACEMENTS[edge][side];

              return (
                <StyledFillet
                  key={`${edge}-${side}`}
                  style={
                    {
                      ...placement.position,
                      '--layout-customization-fillet-center': placement.center,
                    } as CSSProperties
                  }
                />
              );
            },
          )}
        </StyledShape>
      </StyledShapeLayer>
    </>
  );
};
