import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactElement, useCallback, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ResizeHandle } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewPaneWidthConstraints';
import { SplitViewSlidingPaneEffect } from '@/pane-page/components/SplitViewSlidingPaneEffect';
import { splitViewFirstPaneWidthFamilyState } from '@/pane-page/states/splitViewFirstPaneWidthFamilyState';
import { splitViewSlidingPaneState } from '@/pane-page/states/splitViewSlidingPaneState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getSlidingPanesStyle } from '@/pane-page/utils/getSlidingPanesStyle';
import { isSidePanelClosingState } from '@/side-panel/states/isSidePanelClosingState';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

const StyledPanes = styled.div<{ firstPaneWidth: string; isSplit: boolean }>`
  display: ${({ isSplit }) => (isSplit ? 'grid' : 'flex')};
  flex: 1 1 0;
  grid-template-columns:
    clamp(
      ${SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS.min}px,
      ${({ firstPaneWidth }) => firstPaneWidth},
      100% - ${SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS.min}px
    )
    auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  min-height: 0;
  min-width: 0;

  &[data-side-panel-moving='true'] {
    transition: margin calc(${themeCssVariables.animation.duration.normal} * 1s);
  }

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
  }
`;

const StyledGrip = styled.div`
  background: ${themeCssVariables.background.quaternary};
  border-radius: ${themeCssVariables.border.radius.pill};
  corner-shape: round;
  height: ${themeCssVariables.spacing[8]};
  inset-block-start: 50%;
  inset-inline-start: 50%;
  opacity: 0;
  position: absolute;
  transition:
    background calc(${themeCssVariables.animation.duration.fast} * 1s),
    opacity calc(${themeCssVariables.animation.duration.fast} * 1s);
  translate: -50% -50%;
  width: 3px;

  [role='separator']:is(:hover, :focus-visible, [data-resizing]) > & {
    background: ${themeCssVariables.font.color.tertiary};
    opacity: 1;
  }

  [role='separator'][data-resizing] > & {
    background: ${themeCssVariables.accent.accent9};
  }

  :root:dir(rtl) & {
    translate: 50% -50%;
  }

  @media print {
    display: none;
  }
`;

type PanesLayoutProps = {
  splitViewOriginListObjectNamePlural?: string;
  pushedOutPanePosition?: PanePosition | null;
  firstPane: ReactElement;
  secondPane: ReactElement | null;
};

export const PanesLayout = ({
  splitViewOriginListObjectNamePlural,
  pushedOutPanePosition = null,
  firstPane,
  secondPane,
}: PanesLayoutProps) => {
  const { t } = useLingui();
  const panesRef = useRef<HTMLDivElement>(null);
  const hasResizedSincePressRef = useRef(false);
  const [savedWidth, setSavedWidth] = useAtomFamilyState(
    splitViewFirstPaneWidthFamilyState,
    splitViewOriginListObjectNamePlural ?? null,
  );
  const [liveWidth, setLiveWidth] = useState<number | null>(null);
  const [panesWidth, setPanesWidth] = useState(0);
  const setIsResizablePanelDragging = useSetAtomState(
    isResizablePanelDraggingState,
  );
  const isSidePanelOpened = useAtomStateValue(isSidePanelOpenedState);
  const isSidePanelClosing = useAtomStateValue(isSidePanelClosingState);
  const splitViewSlidingPane = useAtomStateValue(splitViewSlidingPaneState);

  const handlePanesDimensionChange = useCallback(
    ({ width }: { width: number }) => {
      setPanesWidth(width);
    },
    [],
  );

  const handleResizePress = () => {
    hasResizedSincePressRef.current = false;
  };

  const handleResizeStart = () => {
    hasResizedSincePressRef.current = true;
    setIsResizablePanelDragging(true);
  };

  const handleWidthCommitted = (width: number) => {
    setSavedWidth(width);
    setLiveWidth(null);
  };

  const handleWidthReset = () => {
    // A click followed by a quick drag ends in a double-click, which must not undo the drag
    if (hasResizedSincePressRef.current) {
      return;
    }

    setSavedWidth(null);
    setLiveWidth(null);
  };

  const handleResizeEnd = () => {
    setLiveWidth(null);
    setIsResizablePanelDragging(false);
  };

  const { min, listDefault } = SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS;
  const isSplit = isDefined(secondPane);
  const maxWidth = Math.max(min, panesWidth - min);
  const defaultWidth = isDefined(splitViewOriginListObjectNamePlural)
    ? listDefault
    : null;
  const width = liveWidth ?? savedWidth ?? defaultWidth;

  const isSidePanelMoving = isSidePanelOpened || isSidePanelClosing;
  const isSlidingPaneOut =
    isDefined(splitViewSlidingPane) &&
    pushedOutPanePosition === splitViewSlidingPane.position;

  return (
    <StyledPanes
      ref={panesRef}
      isSplit={isSplit}
      firstPaneWidth={isDefined(width) ? `${width}px` : '50%'}
      data-side-panel-moving={
        isSidePanelMoving && isDefined(splitViewSlidingPane)
      }
      style={
        isDefined(splitViewSlidingPane)
          ? getSlidingPanesStyle({
              slidingPanePosition: splitViewSlidingPane.position,
              slidingPaneWidth: splitViewSlidingPane.width,
              isSlidingPaneOut,
            })
          : undefined
      }
    >
      <SplitViewSlidingPaneEffect
        pushedOutPanePosition={pushedOutPanePosition}
        isSplit={isSplit}
        panesWidth={panesWidth}
        firstPaneWidth={width}
      />
      {firstPane}
      {isSplit && (
        <>
          <NodeDimensionEffect
            elementRef={panesRef}
            onDimensionChange={handlePanesDimensionChange}
          />
          {!isDefined(splitViewSlidingPane) && (
            <ResizeHandle
              axis="x"
              placement="gap"
              min={min}
              max={maxWidth}
              value={width ?? panesWidth / 2}
              onValueChange={setLiveWidth}
              onValueCommitted={handleWidthCommitted}
              onResizeStart={handleResizeStart}
              onResizeEnd={handleResizeEnd}
              onPointerDown={handleResizePress}
              onDoubleClick={handleWidthReset}
              scale={getUiZoom}
              aria-label={t`Resize split view`}
            >
              <StyledGrip />
            </ResizeHandle>
          )}
          {secondPane}
        </>
      )}
    </StyledPanes>
  );
};
