import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useObjectPermissions } from '@/object-record/hooks/useObjectPermissions';
import { getRecordIndexExportSelections } from '@/object-record/record-index/export/utils/getRecordIndexExportSelections';
import { createRecordExportConnection } from '@/record-export/utils/createRecordExportConnection';
import { useState } from 'react';
import { buildRecordExportQuery } from 'twenty-shared/utils';

export const useExportSingleRecord = ({
  objectMetadataItem,
  recordId,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordId: string;
}) => {
  const { objectMetadataItems } = useObjectMetadataItems();
  const { objectPermissionsByObjectMetadataId } = useObjectPermissions();
  const [connection] = useState(createRecordExportConnection);

  const download = () => {
    const { query, variables } = buildRecordExportQuery({
      objectNameSingular: objectMetadataItem.nameSingular,
      objectNamePlural: objectMetadataItem.namePlural,
      selections: getRecordIndexExportSelections({
        recordFields: objectMetadataItem.fields
          .filter((field) => field.isActive)
          .map((field) => ({ fieldMetadataItemId: field.id })),
        objectMetadataItem,
        objectMetadataItems,
        isLookupColumnsEnabled: false,
        scopedRelationAliases: [],
        objectPermissionsByObjectMetadataId,
      }),
    });

    return connection.exportRecords({
      input: {
        query,
        variables: {
          ...variables,
          // The show page also opens deleted records
          filter: {
            and: [
              { id: { eq: recordId } },
              {
                or: [
                  { deletedAt: { is: 'NULL' } },
                  { deletedAt: { is: 'NOT_NULL' } },
                ],
              },
            ],
          },
        },
      },
    });
  };

  return { download, cancel: connection.cancel };
};
