import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  type ReactNode,
  type RefObject,
  useCallback,
  useId,
  useState,
} from 'react';
import { isDefined } from 'twenty-shared/utils';
import { ResizeHandle } from 'twenty-ui/primitives/layout';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS } from '@/object-record/record-split-view/constants/RecordSplitViewListPaneConstraints';
import { recordSplitViewListPaneWidthFamilyState } from '@/object-record/record-split-view/states/recordSplitViewListPaneWidthFamilyState';
import { getRecordSplitViewListPaneMaxWidth } from '@/object-record/record-split-view/utils/getRecordSplitViewListPaneMaxWidth';
import { isResizablePanelDraggingState } from '@/ui/layout/resizable-panel/states/isResizablePanelDraggingState';
import { getUiZoom } from '@/ui/theme/utils/getUiZoom';
import { NodeDimensionEffect } from '@/ui/utilities/dimensions/components/NodeDimensionEffect';
import { useAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

const StyledListPane = styled.div<{ widthInPixels: number }>`
  display: flex;
  flex: 1;
  min-height: 0;
  min-width: 0;

  &[data-is-record-open='true'] {
    flex: 0 0 ${({ widthInPixels }) => widthInPixels}px;
  }

  &[data-is-hidden='true'] {
    display: none;
  }
`;

type RecordSplitViewListPaneProps = {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'labelPlural'>;
  splitViewRef: RefObject<HTMLDivElement | null>;
  isRecordOpen: boolean;
  isListShown: boolean;
  children: ReactNode;
};

export const RecordSplitViewListPane = ({
  objectMetadataItem,
  splitViewRef,
  isRecordOpen,
  isListShown,
  children,
}: RecordSplitViewListPaneProps) => {
  const { t } = useLingui();
  const listPaneId = useId();
  const [listPaneWidth, setListPaneWidth] = useAtomFamilyState(
    recordSplitViewListPaneWidthFamilyState,
    objectMetadataItem.id,
  );
  const [liveListPaneWidth, setLiveListPaneWidth] = useState<number | null>(
    null,
  );
  const [splitViewWidth, setSplitViewWidth] = useState<number | null>(null);
  const setIsResizablePanelDragging = useSetAtomState(
    isResizablePanelDraggingState,
  );

  const isResizable = isRecordOpen && isListShown;
  const maxListPaneWidth = isDefined(splitViewWidth)
    ? getRecordSplitViewListPaneMaxWidth(splitViewWidth)
    : RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.max;
  const displayedListPaneWidth = Math.min(
    liveListPaneWidth ?? listPaneWidth,
    maxListPaneWidth,
  );

  const handleSplitViewDimensionChange = useCallback(
    ({ width }: { width: number }) => {
      setSplitViewWidth(width);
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
      <StyledListPane
        id={listPaneId}
        role="region"
        aria-label={objectMetadataItem.labelPlural}
        data-is-record-open={isRecordOpen}
        data-is-hidden={isRecordOpen && !isListShown}
        widthInPixels={displayedListPaneWidth}
      >
        {children}
      </StyledListPane>
      {isResizable && (
        <>
          <NodeDimensionEffect
            elementRef={splitViewRef}
            onDimensionChange={handleSplitViewDimensionChange}
          />
          <ResizeHandle
            edge="right"
            placement="gap"
            min={RECORD_SPLIT_VIEW_LIST_PANE_CONSTRAINTS.min}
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
      )}
    </>
  );
};
