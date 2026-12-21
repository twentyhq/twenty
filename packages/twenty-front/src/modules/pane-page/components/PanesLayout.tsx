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
import { SIDE_PANEL_WIDTH_VAR } from '@/side-panel/states/sidePanelWidthState';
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

    > [data-pane-position='second'] {
      transition: translate
        calc(${themeCssVariables.animation.duration.normal} * 1s);
    }
  }

  /* The side panel opens between the panes, so the record also clears the panel's width */
  &[data-sliding-pane-out='second'] > [data-pane-position='second'] {
    translate: var(${SIDE_PANEL_WIDTH_VAR});
  }

  :root:dir(rtl)
    &[data-sliding-pane-out='second']
    > [data-pane-position='second'] {
    translate: calc(-1 * var(${SIDE_PANEL_WIDTH_VAR}));
  }

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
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

  const handleResizeStart = () => {
    setIsResizablePanelDragging(true);
  };

  const handleWidthCommitted = (width: number) => {
    setSavedWidth(width);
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
      data-sliding-pane-out={
        isSlidingPaneOut ? splitViewSlidingPane?.position : undefined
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
              scale={getUiZoom}
              aria-label={t`Resize split view`}
            />
          )}
          {secondPane}
        </>
      )}
    </StyledPanes>
  );
};
