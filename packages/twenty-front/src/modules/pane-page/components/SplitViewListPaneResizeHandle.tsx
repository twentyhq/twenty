import { useLingui } from '@lingui/react/macro';
import { type RefObject, useCallback, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ResizeHandle } from 'twenty-ui/primitives/layout';

import { SplitViewListPaneWidthEffect } from '@/pane-page/components/SplitViewListPaneWidthEffect';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { splitViewListPaneWidthFamilyState } from '@/pane-page/states/splitViewListPaneWidthFamilyState';
import { getSplitViewListPaneMaxWidth } from '@/pane-page/utils/getSplitViewListPaneMaxWidth';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type SplitViewListPaneResizeHandleProps = {
  objectNamePlural: string;
  panesRef: RefObject<HTMLDivElement | null>;
  listPaneId: string;
};

export const SplitViewListPaneResizeHandle = ({
  objectNamePlural,
  panesRef,
  listPaneId,
}: SplitViewListPaneResizeHandleProps) => {
  const { t } = useLingui();
  const [listPaneWidth, setListPaneWidth] = useAtomFamilyState(
    splitViewListPaneWidthFamilyState,
    objectNamePlural,
  );
  const [liveListPaneWidth, setLiveListPaneWidth] = useState<number | null>(
    null,
  );
  const [panesWidth, setPanesWidth] = useState<number | null>(null);
  const setIsResizablePanelDragging = useSetAtomState(
    isResizablePanelDraggingState,
  );

  const maxListPaneWidth = isDefined(panesWidth)
    ? getSplitViewListPaneMaxWidth(panesWidth)
    : SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.max;
  const displayedListPaneWidth = Math.min(
    liveListPaneWidth ?? listPaneWidth,
    maxListPaneWidth,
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
    setListPaneWidth(width);
    setLiveListPaneWidth(null);
  };

  const handleResizeEnd = () => {
    setLiveListPaneWidth(null);
    setIsResizablePanelDragging(false);
  };

  return (
    <>
      <NodeDimensionEffect
        elementRef={panesRef}
        onDimensionChange={handlePanesDimensionChange}
      />
      <SplitViewListPaneWidthEffect
        panesRef={panesRef}
        listPaneWidth={displayedListPaneWidth}
      />
      <ResizeHandle
        axis="x"
        placement="gap"
        min={SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.min}
        max={maxListPaneWidth}
        value={displayedListPaneWidth}
        onValueChange={setLiveListPaneWidth}
        onValueCommitted={handleWidthCommitted}
        onResizeStart={handleResizeStart}
        onResizeEnd={handleResizeEnd}
        scale={getUiZoom}
        aria-label={t`Resize list`}
        aria-controls={listPaneId}
      />
    </>
  );
};
