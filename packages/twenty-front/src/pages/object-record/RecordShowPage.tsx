import { Navigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { RecordShowPageContent } from '@/object-record/record-show/components/RecordShowPageContent';
import { useRecordShowPageRoute } from '@/object-record/record-show/hooks/useRecordShowPageRoute';
import { useRecordSplitViewRedirect } from '@/object-record/record-split-view/hooks/useRecordSplitViewRedirect';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPage = () => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const {
    objectNameSingular,
    objectRecordId,
    objectMetadataItem,
    hasSplitViewSuffix,
  } = useRecordShowPageRoute();

  const splitViewRedirect = useRecordSplitViewRedirect({
    objectMetadataItem,
    objectRecordId,
    hasSplitViewSuffix,
  });

  if (isInSidePanel && !isDefined(objectMetadataItem)) {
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
