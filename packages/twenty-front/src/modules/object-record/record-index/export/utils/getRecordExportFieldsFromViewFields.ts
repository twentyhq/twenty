import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRecordFieldColumnHeader } from '@/object-record/record-column-lookup/utils/getRecordFieldColumnHeader';
import { getRelationLookupTarget } from '@/object-record/record-column-lookup/utils/getRelationLookupTarget';
import { getRecordExportFields } from '@/object-record/record-index/export/utils/getRecordExportFields';
import { getRecordExportSubFieldLabels } from '@/object-record/record-index/export/utils/getRecordExportSubFieldLabels';
import { findById, isDefined } from 'twenty-shared/utils';
import { type ViewDraftFieldInput } from '~/generated-metadata/graphql';

// Mirrors how the server export reads a view's fields, for exports small enough to build in the browser
export const getRecordExportFieldsFromViewFields = ({
  viewFields,
  objectMetadataItem,
  objectMetadataItems,
}: {
  viewFields: ViewDraftFieldInput[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): ReturnType<typeof getRecordExportFields> =>
  viewFields.flatMap((viewField) => {
    const fieldMetadataItem = objectMetadataItem.fields.find(
      findById(viewField.fieldMetadataId),
    );

    if (!isDefined(fieldMetadataItem)) {
      return [];
    }

    if (!isDefined(viewField.relationTargetFieldMetadataId)) {
      const { label } = getRecordFieldColumnHeader({
        fieldMetadataItem,
        columnKind: { kind: 'field' },
        customLabel: viewField.label,
      });

      return getRecordExportFields({
        columns: [
          {
            label,
            type: fieldMetadataItem.type,
            metadata: {
              fieldName: fieldMetadataItem.name,
              relationType: fieldMetadataItem.relation?.type,
              morphRelations: fieldMetadataItem.morphRelations ?? [],
            },
          },
        ],
        objectMetadataItems,
      });
    }

    const lookupTarget = getRelationLookupTarget({
      relationFieldMetadataItem: fieldMetadataItem,
      relationTargetFieldMetadataId: viewField.relationTargetFieldMetadataId,
      objectMetadataItems,
    });

    if (!isDefined(lookupTarget)) {
      return [];
    }

    const { lookupTargetFieldMetadataItem } = lookupTarget;
    const { label } = getRecordFieldColumnHeader({
      fieldMetadataItem,
      columnKind: { kind: 'lookup', lookupTarget },
      customLabel: viewField.label,
    });

    return [
      {
        name: lookupTargetFieldMetadataItem.name,
        label,
        type: lookupTargetFieldMetadataItem.type,
        subFieldLabels: getRecordExportSubFieldLabels(
          lookupTargetFieldMetadataItem.type,
        ),
        relationFieldName: fieldMetadataItem.name,
      },
    ];
  });
