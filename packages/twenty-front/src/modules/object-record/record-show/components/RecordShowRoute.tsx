import { isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { RecordShowRouteContent } from '@/object-record/record-show/components/RecordShowRouteContent';
import { RecordSplitViewRouteRedirect } from '@/object-record/record-split-view/components/RecordSplitViewRouteRedirect';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

type RecordShowRouteProps = {
  objectNameSingular?: string;
  objectRecordId?: string;
};

export const RecordShowRoute = ({
  objectNameSingular,
  objectRecordId,
}: RecordShowRouteProps) => {
  const workspaceSurface = useWorkspaceSurface();
  const { objectMetadataItems } = useObjectMetadataItems();

  const routeObjectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.nameSingular === objectNameSingular,
  );

  const recordShowRouteContent = (
    <RecordShowRouteContent
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
    />
  );

  if (isDefined(routeObjectMetadataItem)) {
    return (
      <RecordSplitViewRouteRedirect
        objectMetadataItem={routeObjectMetadataItem}
        objectRecordId={objectRecordId}
      >
        {recordShowRouteContent}
      </RecordSplitViewRouteRedirect>
    );
  }

  if (workspaceSurface.type === 'side-panel') {
    return <WorkspaceRouteUnavailable />;
  }

  return recordShowRouteContent;
};
