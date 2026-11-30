import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { generateDepthRecordGqlFieldsFromFields } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromFields';
import { addLookupTargetsToRecordGqlFields } from '@/object-record/record-column-lookup/utils/addLookupTargetsToRecordGqlFields';
import { getRelationLookupTarget } from '@/object-record/record-column-lookup/utils/getRelationLookupTarget';
import { type RecordGqlFields } from 'twenty-shared/types';
import { filterDuplicatesById, findById, isDefined } from 'twenty-shared/utils';
import { type ViewDraftFieldInput } from '~/generated-metadata/graphql';

// Without an explicit selection a query returns relation ids only, not the related records lookups read
export const getRecordExportRecordGqlFields = ({
  viewFields,
  objectMetadataItem,
  objectMetadataItems,
}: {
  viewFields: ViewDraftFieldInput[];
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>;
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): RecordGqlFields => {
  const viewFieldMetadataItems = viewFields
    .map((viewField) =>
      objectMetadataItem.fields.find(findById(viewField.fieldMetadataId)),
    )
    .filter(isDefined);

  return addLookupTargetsToRecordGqlFields({
    recordGqlFields: {
      id: true,
      ...generateDepthRecordGqlFieldsFromFields({
        objectMetadataItems,
        sourceObjectMetadataItem: objectMetadataItem,
        fields: viewFieldMetadataItems.filter(filterDuplicatesById),
        depth: 1,
      }),
    },
    lookupTargets: viewFields
      .map((viewField) => {
        const fieldMetadataItem = objectMetadataItem.fields.find(
          findById(viewField.fieldMetadataId),
        );

        return isDefined(fieldMetadataItem) &&
          isDefined(viewField.relationTargetFieldMetadataId)
          ? getRelationLookupTarget({
              relationFieldMetadataItem: fieldMetadataItem,
              relationTargetFieldMetadataId:
                viewField.relationTargetFieldMetadataId,
              objectMetadataItems,
            })
          : undefined;
      })
      .filter(isDefined),
  });
};
