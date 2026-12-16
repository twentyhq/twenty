import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { type RefObject, useCallback, useState } from 'react';
import { ResizeHandle } from 'twenty-ui/primitives/layout';

import { SPLIT_VIEW_LIST_PANE_WIDTH_CHANGE_SOURCE } from '@/pane-page/constants/SplitViewListPaneWidthChangeSource';
import { SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS } from '@/pane-page/constants/SplitViewListPaneWidthConstraints';
import { splitViewListPaneWidthFamilyState } from '@/pane-page/states/splitViewListPaneWidthFamilyState';
import { getSplitViewListPaneMaxWidth } from '@/pane-page/utils/getSplitViewListPaneMaxWidth';
import { setSplitViewListPaneWidthCssVariable } from '@/pane-page/utils/setSplitViewListPaneWidthCssVariable';
import { ResizablePanelWidthChangeEffect } from '@/ui/layout/resizable-panel/components/ResizablePanelWidthChangeEffect';
import { useResizablePanelWidthChange } from '@/ui/layout/resizable-panel/hooks/useResizablePanelWidthChange';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';

type SplitViewListPaneResizeHandleProps = {
  objectNamePlural: string;
  panesRef: RefObject<HTMLDivElement | null>;
};

export const SplitViewListPaneResizeHandle = ({
  objectNamePlural,
  panesRef,
}: SplitViewListPaneResizeHandleProps) => {
  const { t } = useLingui();
  const store = useStore();
  const [listPaneWidth, setListPaneWidth] = useAtomFamilyState(
    splitViewListPaneWidthFamilyState,
    objectNamePlural,
  );
  const [liveListPaneWidth, setLiveListPaneWidth] = useState<number | null>(
    null,
  );
  const [maxListPaneWidth, setMaxListPaneWidth] = useState(
    SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.max,
  );
  const { startWidthChange, stopWidthChange } = useResizablePanelWidthChange(
    SPLIT_VIEW_LIST_PANE_WIDTH_CHANGE_SOURCE,
  );

  const handlePanesDimensionChange = useCallback(
    ({ width }: { width: number }) => {
      const nextMaxListPaneWidth = getSplitViewListPaneMaxWidth(width);

      setMaxListPaneWidth(nextMaxListPaneWidth);
      setSplitViewListPaneWidthCssVariable({
        panesElement: panesRef.current,
        listPaneWidth: Math.min(
          store.get(
            splitViewListPaneWidthFamilyState.atomFamily(objectNamePlural),
          ),
          nextMaxListPaneWidth,
        ),
      });
    },
    [objectNamePlural, panesRef, store],
  );

  const handleValueChange = (width: number) => {
    setLiveListPaneWidth(width);
    setSplitViewListPaneWidthCssVariable({
      panesElement: panesRef.current,
      listPaneWidth: width,
    });
  };

  const handleResizeStart = () => {
    startWidthChange();
  };

  const handleWidthCommitted = (width: number) => {
    setListPaneWidth(width);
    setLiveListPaneWidth(null);
  };

  const handleResizeEnd = () => {
    setLiveListPaneWidth(null);
    stopWidthChange();
  };

  return (
    <>
      <ResizablePanelWidthChangeEffect
        source={SPLIT_VIEW_LIST_PANE_WIDTH_CHANGE_SOURCE}
      />
      <NodeDimensionEffect
        elementRef={panesRef}
        onDimensionChange={handlePanesDimensionChange}
      />
      <ResizeHandle
        axis="x"
        placement="gap"
        min={SPLIT_VIEW_LIST_PANE_WIDTH_CONSTRAINTS.min}
        max={maxListPaneWidth}
        value={liveListPaneWidth ?? listPaneWidth}
        onValueChange={handleValueChange}
        onValueCommitted={handleWidthCommitted}
        onResizeStart={handleResizeStart}
        onResizeEnd={handleResizeEnd}
        scale={getUiZoom}
        aria-label={t`Resize list`}
      />
    </>
  );
};
