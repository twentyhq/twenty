import { type Location } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type SplitViewHistoryState } from '@/object-record/record-split-view/types/SplitViewHistoryState';
import { buildSplitViewPathWithListFirstAndRecordSecond } from '@/object-record/record-split-view/utils/buildSplitViewPathWithListFirstAndRecordSecond';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';

export const getRecordSplitViewRedirect = ({
  objectMetadataItem,
  objectRecordId,
  hasSplitViewSuffix,
  isInSplitViewPane,
  openRecordIn,
  location,
  historyState,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem | undefined;
  objectRecordId: string | undefined;
  hasSplitViewSuffix: boolean;
  isInSplitViewPane: boolean;
  openRecordIn: OpenRecordIn;
  location: Location;
  historyState: SplitViewHistoryState;
}) => {
  if (
    openRecordIn !== OpenRecordIn.SPLIT_VIEW ||
    isInSplitViewPane ||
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
