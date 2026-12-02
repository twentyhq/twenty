import { useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { SplitViewHistoryStateContext } from '@/object-record/record-split-view/contexts/SplitViewHistoryStateContext';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { buildSplitViewPathWithListFirstAndRecordSecond } from '@/object-record/record-split-view/utils/buildSplitViewPathWithListFirstAndRecordSecond';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

export const useRecordSplitViewRedirect = ({
  objectMetadataItem,
  objectRecordId,
  hasSplitViewSuffix,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem | undefined;
  objectRecordId: string | undefined;
  hasSplitViewSuffix: boolean;
}) => {
  const location = useLocation();
  const splitViewPane = useContext(SplitViewPaneContext);
  const historyState =
    useContext(SplitViewHistoryStateContext) ??
    getSplitViewHistoryState(location.state);
  const openRecordIn = useRecordOpeningDestination(
    objectMetadataItem?.nameSingular ?? '',
  );

  if (
    openRecordIn !== OpenRecordIn.SPLIT_VIEW ||
    isDefined(splitViewPane) ||
    hasSplitViewSuffix ||
    historyState.standaloneRecordPathname === location.pathname ||
    !isDefined(objectMetadataItem) ||
    !isDefined(objectRecordId)
  ) {
    return null;
  }

  const to = buildSplitViewPathWithListFirstAndRecordSecond({
    objectMetadataItem,
    recordLocation: location,
    objectRecordId,
  });

  if (!isDefined(to)) {
    return null;
  }

  const parentView = historyState.parentViews?.first;
  const shouldTransferParentView =
    isDefined(parentView) &&
    parentView.parentViewObjectNameSingular === objectMetadataItem.nameSingular;

  return {
    to,
    state: getStateWithSplitViewHistoryState({
      state: location.state,
      splitViewHistoryState: {
        secondPaneRevealId: location.key,
        parentViews: shouldTransferParentView
          ? { second: parentView }
          : undefined,
      },
    }),
  };
};
