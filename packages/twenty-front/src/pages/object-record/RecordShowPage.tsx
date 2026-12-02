import { useContext } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useRecordOpeningDestination } from '@/object-record/hooks/useRecordOpeningDestination';
import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { SplitViewHistoryStateContext } from '@/object-record/record-split-view/contexts/SplitViewHistoryStateContext';
import { getSplitViewHistoryState } from '@/object-record/record-split-view/utils/getSplitViewHistoryState';
import { getStateWithSplitViewHistoryState } from '@/object-record/record-split-view/utils/getStateWithSplitViewHistoryState';
import { getRecordBesideListSplitViewPath } from '@/object-record/record-split-view/utils/getRecordBesideListSplitViewPath';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPage = () => {
  const {
    objectNameSingular,
    objectRecordId,
    '*': splitViewSecondPanePathname,
  } = useParams();
  const location = useLocation();
  const historyState =
    useContext(SplitViewHistoryStateContext) ??
    getSplitViewHistoryState(location.state);
  const splitViewPane = useContext(SplitViewPaneContext);
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const openRecordIn = useRecordOpeningDestination(objectNameSingular ?? '');
  const { objectMetadataItems } = useObjectMetadataItems();
  const routeObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === objectNameSingular,
  );

  if (isInSidePanel && !isDefined(routeObjectMetadataItem)) {
    return <WorkspaceRouteUnavailable />;
  }

  const isInSplitView =
    isDefined(splitViewPane) || isDefined(splitViewSecondPanePathname);

  const shouldOpenBesideList =
    openRecordIn === OpenRecordIn.SPLIT_VIEW &&
    !isInSplitView &&
    historyState.standaloneRecordPathname !== location.pathname &&
    isDefined(routeObjectMetadataItem) &&
    isDefined(objectRecordId);

  const splitViewPath = shouldOpenBesideList
    ? getRecordBesideListSplitViewPath({
        objectMetadataItem: routeObjectMetadataItem,
        recordLocation: location,
        objectRecordId,
      })
    : null;

  if (isDefined(splitViewPath)) {
    const parentView = historyState.parentViews?.first;
    return (
      <Navigate
        to={splitViewPath}
        state={getStateWithSplitViewHistoryState({
          state: location.state,
          splitViewHistoryState: {
            secondPaneRevealId: location.key,
            parentViews:
              isDefined(parentView) &&
              parentView.parentViewObjectNameSingular === objectNameSingular
                ? { second: parentView }
                : undefined,
          },
        })}
        replace
      />
    );
  }

  const CoreObjectShowPage = findCoreObjectShowPage(objectNameSingular);

  if (isDefined(CoreObjectShowPage) && isDefined(objectRecordId)) {
    return <CoreObjectShowPage objectRecordId={objectRecordId} />;
  }

  return (
    <RecordShowPageContent
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
    />
  );
};
