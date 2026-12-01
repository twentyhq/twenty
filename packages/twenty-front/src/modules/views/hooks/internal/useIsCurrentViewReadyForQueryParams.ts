import { useParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';

export const useIsCurrentViewReadyForQueryParams = () => {
  const { objectNamePlural } = useParams();
  const { objectMetadataItem } = useRecordIndexContextOrThrow();
  const { currentView } = useGetCurrentViewOnly();

  // Right after moving to another object's index, the record index still holds the previous object for a render
  const isRouteObjectLoaded =
    !isDefined(objectNamePlural) ||
    objectNamePlural === objectMetadataItem.namePlural;

  return (
    isRouteObjectLoaded &&
    currentView?.objectMetadataId === objectMetadataItem.id
  );
};
