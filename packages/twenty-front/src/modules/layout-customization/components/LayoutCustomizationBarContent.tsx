import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  MotionConfig,
  motion,
  useDragControls,
  usePresence,
} from 'framer-motion';
import {
  type AnimationEvent,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useId,
  useRef,
  useState,
} from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';
import { IconGripVertical, IconPaint } from 'twenty-ui/icon';
import { VisuallyHidden } from 'twenty-ui/primitives/accessibility';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';

import { LayoutCustomizationBarActions } from '@/layout-customization/components/LayoutCustomizationBarActions';
import { LayoutCustomizationBarShape } from '@/layout-customization/components/LayoutCustomizationBarShape';
import { useLayoutCustomizationBarDocking } from '@/layout-customization/hooks/useLayoutCustomizationBarDocking';
import { useLayoutCustomizationRecordPageObject } from '@/layout-customization/hooks/useLayoutCustomizationRecordPageObject';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { removeInterfaceZoomFromPagePoint } from '@/layout-customization/utils/removeInterfaceZoomFromPagePoint';
import { RootStackingContextZIndices } from '@/ui/layout/constants/RootStackingContextZIndices';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';

const KEYBOARD_DOCKING_EDGES: Partial<
  Record<string, LayoutCustomizationBarEdge>
> = {
  ArrowUp: 'top',
  ArrowDown: 'bottom',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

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

  @media print {
    display: none;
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

const StyledDragHandle = styled.button`
  align-items: center;
  background: none;
  border: none;
  border-radius: ${themeCssVariables.border.radius.pill};
  color: inherit;
  cursor: grab;
  display: flex;
  flex-shrink: 0;
  height: ${themeCssVariables.spacing[6]};
  justify-content: center;
  opacity: 0.7;
  padding: 0;
  touch-action: none;
  width: ${themeCssVariables.spacing[5]};

  &:hover,
  &:focus-visible {
    background: ${themeCssVariables.background.transparent.light};
    opacity: 1;
  }

  &:focus-visible {
    outline: 1px solid currentColor;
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

type LayoutCustomizationBarContentProps = {
  gutter: number;
};

export const LayoutCustomizationBarContent = ({
  gutter,
}: LayoutCustomizationBarContentProps) => {
  const theme = useTheme();
  const { t } = useLingui();

  const [isPresent, safeToRemove] = usePresence();
  const dragControls = useDragControls();
  const presenceRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const dragHandleDescriptionId = useId();
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [barSize, setBarSize] = useState({ width: 0, height: 0 });

  const {
    offsetX,
    offsetY,
    maxOffset,
    dockedEdges,
    isMoving,
    startMoving,
    dockToClosestEdge,
    dockToEdge,
    returnHome,
  } = useLayoutCustomizationBarDocking({ barSize, viewportSize, gutter });

  const isMeasured = viewportSize.width > 0 && barSize.width > 0;

  const { recordPageLayoutObject } = useLayoutCustomizationRecordPageObject();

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

  const handleDragHandlePointerDown = (
    event: PointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    dragControls.start(event);
  };

  const handleDragHandleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const edge = KEYBOARD_DOCKING_EDGES[event.key];

    if (event.key !== 'Home' && !isDefined(edge)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (isDefined(edge)) {
      dockToEdge(edge);
    } else {
      returnHome();
    }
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
          maxOffset={maxOffset}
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
          dragConstraints={{
            left: 0,
            top: 0,
            right: maxOffset.x,
            bottom: maxOffset.y,
          }}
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
              type="button"
              aria-label={t`Move layout customization bar`}
              aria-keyshortcuts={doNotTranslate(
                'ArrowUp ArrowDown ArrowLeft ArrowRight Home',
              )}
              aria-describedby={dragHandleDescriptionId}
              onPointerDown={handleDragHandlePointerDown}
              onKeyDown={handleDragHandleKeyDown}
              onDoubleClick={returnHome}
            >
              <IconGripVertical size={theme.icon.size.md} />
            </StyledDragHandle>
          </Tooltip>
          <VisuallyHidden id={dragHandleDescriptionId}>
            {t`Use the arrow keys to dock it to an edge, or Home to put it back in the corner`}
          </VisuallyHidden>
          <StyledTitle>
            <IconPaint size={theme.icon.size.md} />
            <StyledTitleText>{title}</StyledTitleText>
          </StyledTitle>
          <LayoutCustomizationBarActions />
        </StyledBar>
      </MotionConfig>
      <NodeDimensionEffect
        elementRef={barRef}
        onDimensionChange={handleBarResize}
      />
    </StyledPresence>
  );
};
