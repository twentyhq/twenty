import { Navigate, useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';
import { useRecordSplitViewRedirect } from '@/object-record/record-split-view/hooks/useRecordSplitViewRedirect';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPage = () => {
  const {
    objectNameSingular,
    objectRecordId,
    '*': splitViewSecondPanePathname,
  } = useParams();
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const { objectMetadataItems } = useObjectMetadataItems();
  const routeObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === objectNameSingular,
  );

  const splitViewRedirect = useRecordSplitViewRedirect({
    objectMetadataItem: routeObjectMetadataItem,
    objectRecordId,
    hasSplitViewSuffix: isDefined(splitViewSecondPanePathname),
  });

  if (isInSidePanel && !isDefined(routeObjectMetadataItem)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (isDefined(splitViewRedirect)) {
    return (
      <Navigate
        to={splitViewRedirect.to}
        state={splitViewRedirect.state}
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
