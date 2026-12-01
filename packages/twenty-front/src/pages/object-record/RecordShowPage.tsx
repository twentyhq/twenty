import { useContext } from 'react';
import { useParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';
import { SplitView } from '@/object-record/record-split-view/components/SplitView';
import { SplitViewPaneContext } from '@/object-record/record-split-view/contexts/SplitViewPaneContext';
import { useIsRecordOpenedInSplitView } from '@/object-record/record-split-view/hooks/useIsRecordOpenedInSplitView';
import { getSplitViewPath } from '@/object-record/record-split-view/utils/getSplitViewPath';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPage = () => {
  const {
    objectNameSingular,
    objectRecordId,
    '*': splitViewSecondPanePathname,
  } = useParams();
  const workspaceSurface = useWorkspaceSurface();
  const splitViewPane = useContext(SplitViewPaneContext);
  const { objectMetadataItems } = useObjectMetadataItems();
  const isRecordOpenedInSplitView =
    useIsRecordOpenedInSplitView(objectNameSingular);

  const routeObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === objectNameSingular,
  );

  if (
    workspaceSurface.type === 'side-panel' &&
    !isDefined(routeObjectMetadataItem)
  ) {
    return <WorkspaceRouteUnavailable />;
  }

  const isInSplitView =
    isDefined(splitViewPane) || isDefined(splitViewSecondPanePathname);

  const splitViewPath =
    isRecordOpenedInSplitView &&
    !isInSplitView &&
    isDefined(routeObjectMetadataItem) &&
    isDefined(objectRecordId)
      ? getSplitViewPath({
          firstPaneLocation: {
            pathname: getAppPath(AppPath.RecordIndexPage, {
              objectNamePlural: routeObjectMetadataItem.namePlural,
            }),
            search: '',
            hash: '',
          },
          secondPaneLocation: {
            pathname: getAppPath(AppPath.RecordShowPage, {
              objectNameSingular: routeObjectMetadataItem.nameSingular,
              objectRecordId,
            }),
            search: '',
            hash: '',
          },
        })
      : null;

  if (isDefined(splitViewPath)) {
    return <NavigatePreservingSearchAndHash to={splitViewPath} />;
  }

  const CoreObjectShowPage = findCoreObjectShowPage(objectNameSingular);

  const recordShowContent =
    isDefined(CoreObjectShowPage) && isDefined(objectRecordId) ? (
      <CoreObjectShowPage objectRecordId={objectRecordId} />
    ) : (
      <RecordShowPageContent
        parameters={{ objectNameSingular, objectRecordId }}
      />
    );

  if (
    workspaceSurface.type === 'side-panel' ||
    !isDefined(routeObjectMetadataItem)
  ) {
    return recordShowContent;
  }

  return (
    <SplitView objectMetadataItem={routeObjectMetadataItem}>
      {recordShowContent}
    </SplitView>
  );
};
