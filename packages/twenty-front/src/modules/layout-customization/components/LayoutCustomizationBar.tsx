import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  type MotionStyle,
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
  usePresence,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { useAtomValue } from 'jotai';
import {
  type AnimationEvent,
  type CSSProperties,
  type PointerEvent,
  useCallback,
  useRef,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconCheck, IconGripVertical, IconPaint } from 'twenty-ui/icon';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { LayoutCustomizationBarMenuDropdown } from '@/layout-customization/components/LayoutCustomizationBarMenuDropdown';
import { LayoutCustomizationBarResetConfirmationModal } from '@/layout-customization/components/LayoutCustomizationBarResetConfirmationModal';
import { LAYOUT_CUSTOMIZATION_BAR_CORNER_ROUNDNESS_RAMP } from '@/layout-customization/constants/LayoutCustomizationBarCornerRoundnessRamp';
import { LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarCornerSnapDistance';
import { LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarGooFilterId';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { useIsLayoutCustomizationDirty } from '@/layout-customization/hooks/useIsLayoutCustomizationDirty';
import { useSaveLayoutCustomization } from '@/layout-customization/hooks/useSaveLayoutCustomization';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { getLayoutCustomizationBarCornerRoundness } from '@/layout-customization/utils/getLayoutCustomizationBarCornerRoundness';
import { getLayoutCustomizationBarFillets } from '@/layout-customization/utils/getLayoutCustomizationBarFillets';
import { getLayoutCustomizationBarSnappedOffset } from '@/layout-customization/utils/getLayoutCustomizationBarSnappedOffset';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { PageLayoutType } from '~/generated-metadata/graphql';

const StyledGooDefinitions = styled.svg`
  height: 0;
  position: absolute;
  width: 0;
`;

const StyledPresence = styled.div`
  animation: layout-customization-bar-fade-in
    calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out both;
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: ${RootStackingContextZIndices.LayoutCustomizationBar};

  &[data-exiting] {
    animation: layout-customization-bar-fade-out
      calc(${themeCssVariables.animation.duration.normal} * 1s) ease-out both;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &[data-exiting] {
      animation-duration: 1ms;
    }
  }

  @keyframes layout-customization-bar-fade-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @keyframes layout-customization-bar-fade-out {
    from {
      opacity: 1;
    }
    to {
      opacity: 0;
    }
  }
`;

const StyledShapeLayer = styled.div`
  inset: 0;
  pointer-events: none;
  position: absolute;

  &[data-liquid] {
    filter: url(#${LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID});
  }
`;

const StyledEdge = styled.div`
  background: ${themeCssVariables.color.blue};
  position: absolute;

  &[data-edge='top'],
  &[data-edge='bottom'] {
    height: calc(
      var(--layout-customization-gutter) + ${themeCssVariables.spacing[12]}
    );
    left: calc(-1 * ${themeCssVariables.spacing[12]});
    right: calc(-1 * ${themeCssVariables.spacing[12]});
  }

  &[data-edge='left'],
  &[data-edge='right'] {
    bottom: calc(-1 * ${themeCssVariables.spacing[12]});
    top: calc(-1 * ${themeCssVariables.spacing[12]});
    width: calc(
      var(--layout-customization-gutter) + ${themeCssVariables.spacing[12]}
    );
  }

  &[data-edge='top'] {
    top: calc(-1 * ${themeCssVariables.spacing[12]});
  }

  &[data-edge='bottom'] {
    bottom: calc(-1 * ${themeCssVariables.spacing[12]});
  }

  &[data-edge='left'] {
    left: calc(-1 * ${themeCssVariables.spacing[12]});
  }

  &[data-edge='right'] {
    right: calc(-1 * ${themeCssVariables.spacing[12]});
  }
`;

const StyledAnchor = styled.div`
  align-items: flex-start;
  box-sizing: border-box;
  display: flex;
  inset: 0;
  justify-content: flex-start;
  padding-left: var(--layout-customization-gutter);
  padding-top: var(--layout-customization-gutter);
  pointer-events: none;
  position: absolute;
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
  flex-shrink: 0;
  position: relative;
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

  &[data-docked-edge='top'] {
    top: 0;
  }

  &[data-docked-edge='bottom'] {
    bottom: 0;
  }

  &[data-docked-edge='top'],
  &[data-docked-edge='bottom'] {
    &[data-side='start'] {
      left: calc(-1 * var(--layout-customization-fillet));
    }

    &[data-side='end'] {
      right: calc(-1 * var(--layout-customization-fillet));
    }
  }

  &[data-docked-edge='left'] {
    left: 0;
  }

  &[data-docked-edge='right'] {
    right: 0;
  }

  &[data-docked-edge='left'],
  &[data-docked-edge='right'] {
    &[data-side='start'] {
      top: calc(-1 * var(--layout-customization-fillet));
    }

    &[data-side='end'] {
      bottom: calc(-1 * var(--layout-customization-fillet));
    }
  }

  &[data-docked-edge='top'][data-side='start'] {
    --layout-customization-fillet-center: 0 100%;
  }

  &[data-docked-edge='top'][data-side='end'] {
    --layout-customization-fillet-center: 100% 100%;
  }

  &[data-docked-edge='bottom'][data-side='start'] {
    --layout-customization-fillet-center: 0 0;
  }

  &[data-docked-edge='bottom'][data-side='end'] {
    --layout-customization-fillet-center: 100% 0;
  }

  &[data-docked-edge='left'][data-side='start'] {
    --layout-customization-fillet-center: 100% 0;
  }

  &[data-docked-edge='left'][data-side='end'] {
    --layout-customization-fillet-center: 100% 100%;
  }

  &[data-docked-edge='right'][data-side='start'] {
    --layout-customization-fillet-center: 0 0;
  }

  &[data-docked-edge='right'][data-side='end'] {
    --layout-customization-fillet-center: 0 100%;
  }
`;

const StyledIsland = styled(motion.div)`
  align-items: center;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.onAccent};
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[9]};
  max-width: calc(100% - ${themeCssVariables.spacing[4]});
  padding: 0 ${themeCssVariables.spacing['1.5']};
  pointer-events: auto;
  user-select: none;
`;

const StyledDragHandle = styled.div`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.pill};
  cursor: grab;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[6]};
  justify-content: center;
  opacity: 0.7;
  touch-action: none;
  width: ${themeCssVariables.spacing[5]};

  &:hover {
    background: ${themeCssVariables.background.transparent.light};
    opacity: 1;
  }

  &:active {
    cursor: grabbing;
  }
`;

const StyledTitle = styled.div`
  align-items: center;
  display: flex;
  font-weight: ${themeCssVariables.font.weight.medium};
  gap: ${themeCssVariables.spacing[2]};
  min-width: 0;

  & > svg {
    flex-shrink: 0;
  }
`;

const StyledTitleText = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const StyledActions = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
  margin-left: ${themeCssVariables.spacing[1]};
`;

const StyledSeparator = styled.div`
  background: currentColor;
  height: ${themeCssVariables.spacing[4]};
  opacity: 0.3;
  width: 1px;
`;

type LayoutCustomizationBarContentProps = {
  gutter: number;
  viewportSize: { width: number; height: number };
};

type LayoutCustomizationBarProps = LayoutCustomizationBarContentProps;

const LayoutCustomizationBarContent = ({
  gutter,
  viewportSize,
}: LayoutCustomizationBarContentProps) => {
  const theme = useTheme();
  const { t } = useLingui();

  const { save, isSaving } = useSaveLayoutCustomization();
  const { cancel } = useCancelLayoutCustomization();
  const { isDirty } = useIsLayoutCustomizationDirty();

  const [isPresent, safeToRemove] = usePresence();
  const dragControls = useDragControls();
  const islandX = useMotionValue(0);
  const islandY = useMotionValue(0);
  const contentLayerRef = useRef<HTMLDivElement>(null);
  const islandRef = useRef<HTMLDivElement>(null);
  const [islandSize, setIslandSize] = useState({ width: 0, height: 0 });
  const [dockedEdges, setDockedEdges] = useState<LayoutCustomizationBarEdge[]>([
    'top',
    'left',
  ]);
  const [isMoving, setIsMoving] = useState(false);

  const currentPageLayoutId = useAtomStateValue(currentPageLayoutIdState);
  const persistedPageLayout = useAtomValue(
    pageLayoutPersistedComponentState.atomFamily({
      instanceId: currentPageLayoutId ?? '',
    }),
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);

  const recordPageLayoutObject =
    isDefined(currentPageLayoutId) &&
    persistedPageLayout?.type === PageLayoutType.RECORD_PAGE
      ? objectMetadataItems.find(
          (item) => item.id === persistedPageLayout.objectMetadataId,
        )
      : undefined;

  const title = isDefined(recordPageLayoutObject)
    ? t`${recordPageLayoutObject.labelPlural} layout edition`
    : t`Layout customization`;

  const prefersReducedMotion = useReducedMotion();

  const transition = prefersReducedMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 380, damping: 30 };

  const moveIslandTo = (
    offset: { x: number; y: number },
    edges: LayoutCustomizationBarEdge[],
  ) => {
    setIsMoving(true);
    setDockedEdges([]);

    Promise.all([
      animate(islandX, offset.x, transition),
      animate(islandY, offset.y, transition),
    ]).then(() => {
      setDockedEdges(edges);
      setIsMoving(false);
    });
  };

  const maxOffset = {
    x: viewportSize.width - gutter * 2 - islandSize.width,
    y: viewportSize.height - gutter * 2 - islandSize.height,
  };

  const cornerRoundnessSpring = prefersReducedMotion
    ? { duration: 0 }
    : { stiffness: 900, damping: 60 };

  const getCornerRoundness = ([x, y]: number[]) =>
    getLayoutCustomizationBarCornerRoundness({
      offset: { x, y },
      maxOffset,
      ramp: LAYOUT_CUSTOMIZATION_BAR_CORNER_ROUNDNESS_RAMP,
    });

  const topLeftRoundness = useSpring(
    useTransform(
      [islandX, islandY],
      (offset: number[]) => getCornerRoundness(offset).topLeft,
    ),
    cornerRoundnessSpring,
  );
  const topRightRoundness = useSpring(
    useTransform(
      [islandX, islandY],
      (offset: number[]) => getCornerRoundness(offset).topRight,
    ),
    cornerRoundnessSpring,
  );
  const bottomRightRoundness = useSpring(
    useTransform(
      [islandX, islandY],
      (offset: number[]) => getCornerRoundness(offset).bottomRight,
    ),
    cornerRoundnessSpring,
  );
  const bottomLeftRoundness = useSpring(
    useTransform(
      [islandX, islandY],
      (offset: number[]) => getCornerRoundness(offset).bottomLeft,
    ),
    cornerRoundnessSpring,
  );

  const shapeStyle = {
    x: islandX,
    y: islandY,
    width: islandSize.width,
    height: islandSize.height,
    '--layout-customization-bar-top-left-roundness': topLeftRoundness,
    '--layout-customization-bar-top-right-roundness': topRightRoundness,
    '--layout-customization-bar-bottom-right-roundness': bottomRightRoundness,
    '--layout-customization-bar-bottom-left-roundness': bottomLeftRoundness,
  } as MotionStyle;

  const handlePresenceAnimationEnd = (
    event: AnimationEvent<HTMLDivElement>,
  ) => {
    if (event.target !== event.currentTarget || isPresent) {
      return;
    }

    safeToRemove?.();
  };

  const handleDragStart = () => {
    setIsMoving(true);
    setDockedEdges([]);
  };

  const handleIslandResize = useCallback(() => {
    const island = islandRef.current;

    if (!isDefined(island)) {
      return;
    }

    setIslandSize({ width: island.offsetWidth, height: island.offsetHeight });
  }, []);

  const handleDragEnd = () => {
    const { x, y, edges } = getLayoutCustomizationBarSnappedOffset({
      offset: { x: islandX.get(), y: islandY.get() },
      barSize: islandSize,
      viewportSize,
      gutter,
      cornerSnapDistance: LAYOUT_CUSTOMIZATION_BAR_CORNER_SNAP_DISTANCE,
    });

    moveIslandTo({ x, y }, edges);
  };

  const handleDragHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragControls.start(event);
  };

  const gutterStyle = {
    '--layout-customization-gutter': `${gutter}px`,
  } as CSSProperties;

  return (
    <StyledPresence
      style={gutterStyle}
      data-exiting={!isPresent || undefined}
      onAnimationEnd={handlePresenceAnimationEnd}
    >
      <StyledGooDefinitions aria-hidden>
        <defs>
          <filter
            id={LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID}
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" />
            <feColorMatrix
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 60 -30"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="over" />
          </filter>
        </defs>
      </StyledGooDefinitions>
      <StyledShapeLayer data-liquid={isMoving || undefined}>
        <StyledEdge data-edge="top" />
        <StyledEdge data-edge="bottom" />
        <StyledEdge data-edge="left" />
        <StyledEdge data-edge="right" />
        <StyledAnchor>
          <StyledShape style={shapeStyle}>
            {getLayoutCustomizationBarFillets(dockedEdges).map((fillet) => (
              <StyledFillet
                key={`${fillet.edge}-${fillet.side}`}
                data-docked-edge={fillet.edge}
                data-side={fillet.side}
              />
            ))}
          </StyledShape>
        </StyledAnchor>
      </StyledShapeLayer>
      <StyledAnchor ref={contentLayerRef}>
        <StyledIsland
          ref={islandRef}
          data-globally-prevent-click-outside="true"
          drag
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0}
          dragConstraints={contentLayerRef}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          style={{ x: islandX, y: islandY }}
        >
          <Tooltip
            content={t`Drag to move`}
            description={t`Double-click to put it back in the corner`}
            delay={TooltipDelay.mediumDelay}
          >
            <StyledDragHandle
              aria-label={t`Move layout customization bar`}
              onPointerDown={handleDragHandlePointerDown}
              onDoubleClick={() =>
                moveIslandTo({ x: 0, y: 0 }, ['top', 'left'])
              }
            >
              <IconGripVertical size={theme.icon.size.md} />
            </StyledDragHandle>
          </Tooltip>
          <StyledTitle>
            <IconPaint size={theme.icon.size.md} />
            <StyledTitleText>{title}</StyledTitleText>
          </StyledTitle>
          <StyledActions>
            {isDefined(recordPageLayoutObject) && (
              <>
                <LayoutCustomizationBarMenuDropdown />
                <StyledSeparator />
              </>
            )}
            <SaveAndCancelButtons
              onSave={save}
              onCancel={cancel}
              isSaveDisabled={!isDirty || isSaving}
              isCancelDisabled={isSaving}
              isLoading={isSaving}
              color="inherit"
              saveIcon={IconCheck}
            />
          </StyledActions>
          {isDefined(recordPageLayoutObject) &&
            isDefined(currentPageLayoutId) && (
              <LayoutCustomizationBarResetConfirmationModal
                pageLayoutId={currentPageLayoutId}
              />
            )}
        </StyledIsland>
        <NodeDimensionEffect
          elementRef={islandRef}
          onDimensionChange={handleIslandResize}
        />
      </StyledAnchor>
    </StyledPresence>
  );
};

export const LayoutCustomizationBar = ({
  gutter,
  viewportSize,
}: LayoutCustomizationBarProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  return (
    <AnimatePresence>
      {isLayoutCustomizationModeEnabled && (
        <LayoutCustomizationBarContent
          gutter={gutter}
          viewportSize={viewportSize}
        />
      )}
    </AnimatePresence>
  );
};
