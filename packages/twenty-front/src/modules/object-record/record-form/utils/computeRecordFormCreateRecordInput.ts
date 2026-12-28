import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getFieldMetadataItemGqlFieldName } from '@/object-metadata/utils/getFieldMetadataItemGqlFieldName';
import { buildMorphRelationDraftUpdateInput } from '@/object-record/record-form/utils/buildMorphRelationDraftUpdateInput';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isDefined } from 'twenty-shared/utils';
import { FieldMetadataType } from '~/generated-metadata/graphql';

export const computeRecordFormCreateRecordInput = ({
  draftRecord,
  fieldMetadataItems,
  objectMetadataItems,
}: {
  draftRecord: Partial<ObjectRecord>;
  fieldMetadataItems: FieldMetadataItem[];
  objectMetadataItems: EnrichedObjectMetadataItem[];
}): Partial<ObjectRecord> => {
  const gqlFieldNamesToOmit = new Set<string>();
  const morphJoinColumnValuesToSet: Record<string, string> = {};

  for (const fieldMetadataItem of fieldMetadataItems) {
    if (fieldMetadataItem.type !== FieldMetadataType.MORPH_RELATION) {
      continue;
    }

    const gqlFieldName = getFieldMetadataItemGqlFieldName(fieldMetadataItem);

    if (!(gqlFieldName in draftRecord)) {
      continue;
    }

    const updateInput = buildMorphRelationDraftUpdateInput({
      fieldMetadataItem,
      draftValue: draftRecord[gqlFieldName],
      objectMetadataItems,
    });

    if (!isDefined(updateInput)) {
      continue;
    }

    gqlFieldNamesToOmit.add(gqlFieldName);

    for (const [joinColumnName, joinColumnValue] of Object.entries(
      updateInput,
    )) {
      gqlFieldNamesToOmit.add(joinColumnName);

      if (isDefined(joinColumnValue)) {
        morphJoinColumnValuesToSet[joinColumnName] = joinColumnValue;
      }
    }
  }

  return {
    ...Object.fromEntries(
      Object.entries(draftRecord).filter(
        ([gqlFieldName]) => !gqlFieldNamesToOmit.has(gqlFieldName),
      ),
    ),
    ...morphJoinColumnValuesToSet,
  };
};
