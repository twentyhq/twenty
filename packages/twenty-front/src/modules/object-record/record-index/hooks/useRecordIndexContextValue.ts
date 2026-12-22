import { useCallback } from 'react';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { lastShowPageRecordIdState } from '@/object-record/record-field/ui/states/lastShowPageRecordId';
import { type RecordIndexContextValue } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useHandleIndexIdentifierClick } from '@/object-record/record-index/hooks/useHandleIndexIdentifierClick';
import { useRecordIndexFieldMetadataDerivedStates } from '@/object-record/record-index/hooks/useRecordIndexFieldMetadataDerivedStates';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';

export const useRecordIndexContextValue = ({
  recordIndexId,
  objectMetadataItem,
}: {
  recordIndexId: string;
  objectMetadataItem: EnrichedObjectMetadataItem;
}): RecordIndexContextValue => {
  const setLastShowPageRecordId = useSetAtomComponentState(
    lastShowPageRecordIdState,
  );

  const handleIndexRecordsLoaded = useCallback(() => {
    // TODO: find a better way to reset this state ?
    setLastShowPageRecordId(null);
  }, [setLastShowPageRecordId]);

  const { indexIdentifierUrl } = useHandleIndexIdentifierClick({
    objectMetadataItem,
  });

  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();

  const {
    fieldDefinitionByFieldMetadataItemId,
    fieldMetadataItemByFieldMetadataItemId,
    labelIdentifierFieldMetadataItem,
    recordFieldByFieldMetadataItemId,
  } = useRecordIndexFieldMetadataDerivedStates(
    objectMetadataItem,
    recordIndexId,
  );

  return {
    objectPermissionsByObjectMetadataId,
    recordIndexId,
    viewBarInstanceId: recordIndexId,
    objectNamePlural: objectMetadataItem.namePlural,
    objectNameSingular: objectMetadataItem.nameSingular,
    objectMetadataItem,
    onIndexRecordsLoaded: handleIndexRecordsLoaded,
    indexIdentifierUrl,
    recordFieldByFieldMetadataItemId,
    labelIdentifierFieldMetadataItem,
    fieldMetadataItemByFieldMetadataItemId,
    fieldDefinitionByFieldMetadataItemId,
  };
};
