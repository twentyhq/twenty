import { useFieldMetadataIdsReadByCommandMenuItemRules } from '@/command-menu-item/hooks/useFieldMetadataIdsReadByCommandMenuItemRules';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { useLazyFindManyRecords } from '@/object-record/hooks/useLazyFindManyRecords';
import { ScopedRelationAliasesContext } from '@/object-record/record-column-scope/contexts/ScopedRelationAliasesContext';
import { useRelevantRecordsGqlFields } from '@/object-record/record-field/hooks/useRelevantRecordsGqlFields';
import { useRecordIndexContextOrThrow } from '@/object-record/record-index/contexts/RecordIndexContext';
import { useFindManyRecordIndexTableParams } from '@/object-record/record-index/hooks/useFindManyRecordIndexTableParams';
import { getRecordTableFetchLimit } from '@/object-record/record-table/virtualization/utils/getRecordTableFetchLimit';
import { useContext } from 'react';

export const useRecordIndexTableLazyQuery = (objectNameSingular: string) => {
  const { recordLimit } = useRecordIndexContextOrThrow();
  const params = useFindManyRecordIndexTableParams(objectNameSingular);

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const commandMenuItemRuleFieldMetadataIds =
    useFieldMetadataIdsReadByCommandMenuItemRules(objectMetadataItem);

  const recordGqlFields = useRelevantRecordsGqlFields({
    objectMetadataItem,
    additionalFieldMetadataIds: commandMenuItemRuleFieldMetadataIds,
  });

  const scopedRelationAliases = useContext(ScopedRelationAliasesContext);

  const { fetchMoreRecordsLazy, queryIdentifier, findManyRecordsLazy } =
    useLazyFindManyRecords({
      ...params,
      limit: params.limit ?? getRecordTableFetchLimit({ recordLimit }),
      recordGqlFields,
    });

  return {
    findManyRecordsLazy,
    fetchMoreRecordsLazy,
    // A column's scope changes loaded cells without changing the filter or sort, and its response key follows the scope
    queryIdentifier: `${queryIdentifier}${scopedRelationAliases
      .map(({ responseKey }) => responseKey)
      .toSorted()
      .join()}`,
  };
};
