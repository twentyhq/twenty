import { useContext } from 'react';

import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useRecordIndexTableQuery } from '@/object-record/record-index/hooks/useRecordIndexTableQuery';
import { RecordListAdditionalFieldsContext } from '@/object-record/record-list/contexts/RecordListAdditionalFieldsContext';

export const useRecordListQuery = () => {
  const { objectNameSingular, objectMetadataItem } =
    useRecordIndexContextOrThrow();
  const getAdditionalFieldMetadataIds = useContext(
    RecordListAdditionalFieldsContext,
  );

  return useRecordIndexTableQuery({
    objectNameSingular,
    additionalFieldMetadataIds:
      getAdditionalFieldMetadataIds(objectMetadataItem),
  });
};
