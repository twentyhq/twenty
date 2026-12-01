import { OpenRecordIn } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { findCoreObjectShowPage } from '@/object-core/utils/findCoreObjectShowPage';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useResolveOpenRecordIn } from '@/object-record/record-index/hooks/useResolveOpenRecordIn';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

export const useIsRecordOpenedInSplitView = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'nameSingular'>,
) => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';
  const openRecordIn = useResolveOpenRecordIn(objectMetadataItem.nameSingular);

  const hasCoreObjectShowPage = isDefined(
    findCoreObjectShowPage(objectMetadataItem.nameSingular),
  );

  return (
    !isInSidePanel &&
    !hasCoreObjectShowPage &&
    openRecordIn === OpenRecordIn.SPLIT_VIEW
  );
};
