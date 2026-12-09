import { useEffect, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreCurrentViewTypeComponentState } from '@/context-store/states/contextStoreCurrentViewTypeComponentState';
import { ContextStoreViewType } from '@/context-store/types/ContextStoreViewType';
import { useActiveRecordBoardCard } from '@/object-record/record-board/hooks/useActiveRecordBoardCard';
import { useFocusedRecordBoardCard } from '@/object-record/record-board/hooks/useFocusedRecordBoardCard';
import { PLACEHOLDER_RECORD_INDEX_ID } from '@/object-record/record-index/constants/PlaceholderRecordIndexId';
import { useResetRecordSelection } from '@/object-record/record-selection/hooks/useResetRecordSelection';
import { useActiveRecordTableRow } from '@/object-record/record-table/hooks/useActiveRecordTableRow';
import { useFocusedRecordTableRow } from '@/object-record/record-table/hooks/useFocusedRecordTableRow';
import { getRecordIndexIdFromObjectNamePluralAndViewId } from '@/object-record/utils/getRecordIndexIdFromObjectNamePluralAndViewId';
import { panePageHistoryState } from '@/pane-page/states/panePageHistoryState';
import { type PanePosition } from '@/pane-page/types/PanePosition';
import { getCurrentPanePageHistoryEntry } from '@/pane-page/utils/getCurrentPanePageHistoryEntry';
import { getPanePathnames } from '@/pane-page/utils/getPanePathnames';
import { getRecordIndexObjectNamePluralToCleanUp } from '@/pane-page/utils/getRecordIndexObjectNamePluralToCleanUp';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type PanePageLeaveCleanupEffectProps = {
  panePosition: PanePosition;
};

export const PanePageLeaveCleanupEffect = ({
  panePosition,
}: PanePageLeaveCleanupEffectProps) => {
  const panePageHistory = useAtomStateValue(panePageHistoryState);
  const currentPanePageHistoryEntry =
    getCurrentPanePageHistoryEntry(panePageHistory);

  const panePageId =
    currentPanePageHistoryEntry?.panePageIds[panePosition] ?? null;
  const panePathname =
    getPanePathnames(currentPanePageHistoryEntry?.pathname)[panePosition] ??
    null;

  const [previousPanePage, setPreviousPanePage] = useState({
    id: panePageId,
    pathname: panePathname,
  });

  const recordIndexObjectNamePluralToCleanUp =
    getRecordIndexObjectNamePluralToCleanUp({
      previousPanePage,
      panePageIds: currentPanePageHistoryEntry?.panePageIds,
    });

  const previousPanePageContextStoreInstanceId =
    previousPanePage.id ?? panePosition;

  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
    previousPanePageContextStoreInstanceId,
  );

  const contextStoreCurrentViewType = useAtomComponentStateValue(
    contextStoreCurrentViewTypeComponentState,
    previousPanePageContextStoreInstanceId,
  );

  const recordIndexId = isDefined(recordIndexObjectNamePluralToCleanUp)
    ? getRecordIndexIdFromObjectNamePluralAndViewId(
        recordIndexObjectNamePluralToCleanUp,
        contextStoreCurrentViewId || '',
      )
    : PLACEHOLDER_RECORD_INDEX_ID;

  const { resetRecordSelection } = useResetRecordSelection(recordIndexId);
  const { unfocusRecordTableRow } = useFocusedRecordTableRow(recordIndexId);
  const { deactivateRecordTableRow } = useActiveRecordTableRow(recordIndexId);
  const { deactivateBoardCard } = useActiveRecordBoardCard(recordIndexId);
  const { unfocusBoardCard } = useFocusedRecordBoardCard(recordIndexId);

  useEffect(() => {
    if (panePageId === previousPanePage.id) {
      return;
    }

    setPreviousPanePage({ id: panePageId, pathname: panePathname });

    if (!isDefined(recordIndexObjectNamePluralToCleanUp)) {
      return;
    }

    resetRecordSelection();

    if (contextStoreCurrentViewType === ContextStoreViewType.Table) {
      unfocusRecordTableRow();
      deactivateRecordTableRow();
    }

    if (contextStoreCurrentViewType === ContextStoreViewType.Kanban) {
      deactivateBoardCard();
      unfocusBoardCard();
    }
  }, [
    panePageId,
    panePathname,
    previousPanePage.id,
    recordIndexObjectNamePluralToCleanUp,
    contextStoreCurrentViewType,
    resetRecordSelection,
    unfocusRecordTableRow,
    deactivateRecordTableRow,
    deactivateBoardCard,
    unfocusBoardCard,
  ]);

  return null;
};
