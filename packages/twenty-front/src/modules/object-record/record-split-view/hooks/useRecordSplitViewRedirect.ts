import { useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { SplitViewHistoryStateContext } from '@/object-record/record-split-view/contexts/SplitViewHistoryStateContext';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { getRecordSplitViewRedirect } from '@/object-record/record-split-view/utils/getRecordSplitViewRedirect';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';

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

  return getRecordSplitViewRedirect({
    objectMetadataItem,
    objectRecordId,
    hasSplitViewSuffix,
    isInSplitViewPane: isDefined(splitViewPane),
    openRecordIn,
    location,
    historyState,
  });
};
