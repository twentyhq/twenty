import { OpenRecordIn } from 'twenty-shared/types';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useIsRecordOpenedInSplitView = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'nameSingular'>,
) => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const openRecordIn = useResolveOpenRecordIn(objectMetadataItem.nameSingular);

  return !isInSidePanel && openRecordIn === OpenRecordIn.SPLIT_VIEW;
};
