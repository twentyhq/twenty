import { useParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { NavigatePreservingSearchAndHash } from '@/app/routing/components/NavigatePreservingSearchAndHash';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type RecordShowPageParameters } from '@/object-record/record-show/components/RecordShowPageContent';
import { RecordShowRouteContent } from '@/object-record/record-show/components/RecordShowRouteContent';
import { useIsRecordOpenedInSplitView } from '@/object-record/record-split-view/hooks/useIsRecordOpenedInSplitView';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';

export const RecordShowPage = () => {
  const { objectNameSingular, objectRecordId } =
    useParams<RecordShowPageParameters>();
  const workspaceSurface = useWorkspaceSurface();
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

  if (
    isRecordOpenedInSplitView &&
    isDefined(routeObjectMetadataItem) &&
    isDefined(objectRecordId)
  ) {
    return (
      <NavigatePreservingSearchAndHash
        to={getAppPath(AppPath.RecordSplitViewPage, {
          objectNamePlural: routeObjectMetadataItem.namePlural,
          objectRecordId,
        })}
      />
    );
  }

  return (
    <RecordShowRouteContent
      objectNameSingular={objectNameSingular}
      objectRecordId={objectRecordId}
    />
  );
};
