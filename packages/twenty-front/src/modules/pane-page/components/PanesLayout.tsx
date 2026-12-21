import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type ReactElement, useCallback, useRef, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ResizeHandle } from 'twenty-ui/primitives/layout';

import { SPLIT_VIEW_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewPaneWidthConstraints';
import { splitViewFirstPaneWidthFamilyState } from '@/pane-page/states/splitViewFirstPaneWidthFamilyState';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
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

  @media print {
    display: block;
    min-height: auto;
    min-width: auto;
    overflow: visible;
  }
`;

type PanesLayoutProps = {
  splitViewOriginListObjectNamePlural?: string;
  firstPane: ReactElement;
  secondPane: ReactElement | null;
};

export const PanesLayout = ({
  splitViewOriginListObjectNamePlural,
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

  return (
    <StyledPanes
      ref={panesRef}
      isSplit={isSplit}
      firstPaneWidth={isDefined(width) ? `${width}px` : '50%'}
    >
      {firstPane}
      {isSplit && (
        <>
          <NodeDimensionEffect
            elementRef={panesRef}
            onDimensionChange={handlePanesDimensionChange}
          />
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
          {secondPane}
        </>
      )}
    </StyledPanes>
  );
};
