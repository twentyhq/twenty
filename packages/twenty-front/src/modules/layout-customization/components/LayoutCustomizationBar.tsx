import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  AnimatePresence,
  animate,
  motion,
  useDragControls,
  useMotionValue,
} from 'framer-motion';
import { useAtomValue } from 'jotai';
import {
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
import { LAYOUT_CUSTOMIZATION_BAR_EDGE_SNAP_DISTANCE } from '@/layout-customization/constants/LayoutCustomizationBarEdgeSnapDistance';
import { LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID } from '@/layout-customization/constants/LayoutCustomizationBarGooFilterId';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { useIsLayoutCustomizationDirty } from '@/layout-customization/hooks/useIsLayoutCustomizationDirty';
import { useSaveLayoutCustomization } from '@/layout-customization/hooks/useSaveLayoutCustomization';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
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

const StyledShapeLayer = styled(motion.div)`
  --t-corner-shape: round;

  filter: url(#${LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID});
  inset: 0;
  pointer-events: none;
  position: absolute;
  z-index: ${RootStackingContextZIndices.LayoutCustomizationBar};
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
  justify-content: center;
  padding-top: var(--layout-customization-gutter);
  pointer-events: none;
  position: absolute;
`;

const StyledContentLayer = styled(StyledAnchor)`
  z-index: ${RootStackingContextZIndices.LayoutCustomizationBar};
`;

const StyledShape = styled(motion.div)`
  background: ${themeCssVariables.color.blue};
  border-radius: ${themeCssVariables.border.radius.pill};
  flex-shrink: 0;
`;

const StyledIsland = styled(motion.div)`
  --t-corner-shape: round;
  --tw-button-radius: ${themeCssVariables.border.radius.pill};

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

  const dragControls = useDragControls();
  const islandX = useMotionValue(0);
  const islandY = useMotionValue(0);
  const contentLayerRef = useRef<HTMLDivElement>(null);
  const islandRef = useRef<HTMLDivElement>(null);
  const [islandSize, setIslandSize] = useState({ width: 0, height: 0 });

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

  const transition = {
    duration: theme.animation.duration.normal,
    ease: 'easeOut' as const,
  };

  const moveIslandTo = (offset: { x: number; y: number }) => {
    animate(islandX, offset.x, transition);
    animate(islandY, offset.y, transition);
  };

  const handleIslandResize = useCallback(() => {
    const island = islandRef.current;

    if (!isDefined(island)) {
      return;
    }

    setIslandSize({ width: island.offsetWidth, height: island.offsetHeight });
  }, []);

  const handleDragEnd = () => {
    moveIslandTo(
      getLayoutCustomizationBarSnappedOffset({
        offset: { x: islandX.get(), y: islandY.get() },
        barSize: islandSize,
        viewportSize,
        gutter,
        snapDistance: LAYOUT_CUSTOMIZATION_BAR_EDGE_SNAP_DISTANCE,
      }),
    );
  };

  const handleDragHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragControls.start(event);
  };

  const gutterStyle = {
    '--layout-customization-gutter': `${gutter}px`,
  } as CSSProperties;

  return (
    <>
      <StyledGooDefinitions aria-hidden>
        <defs>
          <filter
            id={LAYOUT_CUSTOMIZATION_BAR_GOO_FILTER_ID}
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="5" />
            <feColorMatrix
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 60 -30"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="over" />
          </filter>
        </defs>
      </StyledGooDefinitions>
      <StyledShapeLayer
        style={gutterStyle}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={transition}
      >
        <StyledEdge data-edge="top" />
        <StyledEdge data-edge="bottom" />
        <StyledEdge data-edge="left" />
        <StyledEdge data-edge="right" />
        <StyledAnchor>
          <StyledShape
            style={{
              x: islandX,
              y: islandY,
              width: islandSize.width,
              height: islandSize.height,
            }}
          />
        </StyledAnchor>
      </StyledShapeLayer>
      <StyledContentLayer ref={contentLayerRef} style={gutterStyle}>
        <StyledIsland
          ref={islandRef}
          data-globally-prevent-click-outside="true"
          drag
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0}
          dragConstraints={contentLayerRef}
          onDragEnd={handleDragEnd}
          style={{ x: islandX, y: islandY }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={transition}
        >
          <Tooltip
            content={t`Drag to move`}
            description={t`Drop it near an edge to dock it`}
            delay={TooltipDelay.mediumDelay}
          >
            <StyledDragHandle
              aria-label={t`Move layout customization bar`}
              onPointerDown={handleDragHandlePointerDown}
              onDoubleClick={() => moveIslandTo({ x: 0, y: 0 })}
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
      </StyledContentLayer>
    </>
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
