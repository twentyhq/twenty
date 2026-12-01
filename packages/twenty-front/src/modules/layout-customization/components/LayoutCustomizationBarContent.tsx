import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  MotionConfig,
  motion,
  useDragControls,
  usePresence,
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
import { LayoutCustomizationBarShape } from '@/layout-customization/components/LayoutCustomizationBarShape';
import { useCancelLayoutCustomization } from '@/layout-customization/hooks/useCancelLayoutCustomization';
import { useIsLayoutCustomizationDirty } from '@/layout-customization/hooks/useIsLayoutCustomizationDirty';
import { useLayoutCustomizationBarDocking } from '@/layout-customization/hooks/useLayoutCustomizationBarDocking';
import { useSaveLayoutCustomization } from '@/layout-customization/hooks/useSaveLayoutCustomization';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { currentPageLayoutIdState } from '@/page-layout/states/currentPageLayoutIdState';
import { pageLayoutPersistedComponentState } from '@/page-layout/states/pageLayoutPersistedComponentState';
import { SaveAndCancelButtons } from '@/settings/components/SaveAndCancelButtons/SaveAndCancelButtons';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { removeInterfaceZoomFromPagePoint } from '@/layout-customization/utils/removeInterfaceZoomFromPagePoint';
import { PageLayoutType } from '~/generated-metadata/graphql';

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

const StyledBar = styled(motion.div)`
  align-items: center;
  box-sizing: border-box;
  color: ${themeCssVariables.font.color.onAccent};
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  height: ${themeCssVariables.spacing[9]};
  left: var(--layout-customization-gutter);
  max-width: calc(100% - ${themeCssVariables.spacing[4]});
  padding: 0 ${themeCssVariables.spacing['1.5']};
  pointer-events: auto;
  position: absolute;
  top: var(--layout-customization-gutter);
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
};

export const LayoutCustomizationBarContent = ({
  gutter,
}: LayoutCustomizationBarContentProps) => {
  const theme = useTheme();
  const { t } = useLingui();

  const { save, isSaving } = useSaveLayoutCustomization();
  const { cancel } = useCancelLayoutCustomization();
  const { isDirty } = useIsLayoutCustomizationDirty();

  const [isPresent, safeToRemove] = usePresence();
  const dragControls = useDragControls();
  const presenceRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [barSize, setBarSize] = useState({ width: 0, height: 0 });

  const {
    offsetX,
    offsetY,
    dockedEdges,
    isMoving,
    startMoving,
    dockToClosestEdge,
    returnHome,
  } = useLayoutCustomizationBarDocking({ barSize, viewportSize, gutter });

  const isMeasured = viewportSize.width > 0 && barSize.width > 0;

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

  const handleBarResize = useCallback(() => {
    const bar = barRef.current;

    if (!isDefined(bar)) {
      return;
    }

    setBarSize({ width: bar.offsetWidth, height: bar.offsetHeight });
  }, []);

  const handlePresenceAnimationEnd = (
    event: AnimationEvent<HTMLDivElement>,
  ) => {
    if (event.target !== event.currentTarget || isPresent) {
      return;
    }

    safeToRemove?.();
  };

  const handleDragHandlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragControls.start(event);
  };

  return (
    <StyledPresence
      ref={presenceRef}
      style={
        { '--layout-customization-gutter': `${gutter}px` } as CSSProperties
      }
      data-exiting={!isPresent || undefined}
      onAnimationEnd={handlePresenceAnimationEnd}
    >
      <NodeDimensionEffect
        elementRef={presenceRef}
        onDimensionChange={setViewportSize}
      />
      {isMeasured && (
        <LayoutCustomizationBarShape
          offsetX={offsetX}
          offsetY={offsetY}
          barSize={barSize}
          viewportSize={viewportSize}
          gutter={gutter}
          dockedEdges={dockedEdges}
          isLiquid={isMoving}
        />
      )}
      <MotionConfig transformPagePoint={removeInterfaceZoomFromPagePoint}>
        <StyledBar
          ref={barRef}
          data-globally-prevent-click-outside="true"
          drag
          dragControls={dragControls}
          dragListener={false}
          dragMomentum={false}
          dragElastic={0}
          dragConstraints={presenceRef}
          onDragStart={startMoving}
          onDragEnd={dockToClosestEdge}
          style={{ x: offsetX, y: offsetY }}
        >
          <Tooltip
            content={t`Drag to move`}
            description={t`Double-click to put it back in the corner`}
            delay={TooltipDelay.mediumDelay}
          >
            <StyledDragHandle
              aria-label={t`Move layout customization bar`}
              onPointerDown={handleDragHandlePointerDown}
              onDoubleClick={returnHome}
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
        </StyledBar>
      </MotionConfig>
      <NodeDimensionEffect
        elementRef={barRef}
        onDimensionChange={handleBarResize}
      />
    </StyledPresence>
  );
};
