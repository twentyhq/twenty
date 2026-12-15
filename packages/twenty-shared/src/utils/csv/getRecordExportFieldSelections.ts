import { COMPOSITE_FIELD_SUB_FIELD_LABELS } from '@/constants/CompositeFieldSubFieldLabels';
import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type RecordExportSelection } from '@/utils/csv/buildRecordExportColumnsFromSelection';
import {
  computeMorphRelationGqlFieldJoinColumnName,
  computeRelationGqlFieldJoinColumnName,
} from '@/utils/fieldMetadata/compute-relation-gql-field-join-column-name';

const SUB_FIELD_NAMES_BY_FIELD_TYPE: Partial<
  Record<`${FieldMetadataType}`, Record<string, string>>
> = COMPOSITE_FIELD_SUB_FIELD_LABELS;

export type RecordExportFieldMetadata = {
  name: string;
  type: `${FieldMetadataType}`;
  relation?: { type: `${RelationType}` } | null;
  morphRelations?:
    | {
        type: `${RelationType}`;
        // Named after the target field, which keeps its name when the morph field is renamed
        sourceFieldMetadata: { name: string };
        targetObjectMetadata: { nameSingular: string; namePlural: string };
      }[]
    | null;
};

const toScalarSelections = (fieldNames: string[]): RecordExportSelection[] =>
  fieldNames.map((fieldName) => ({ fieldName, selections: [] }));

// A relation exports its join columns, as relations are re-imported by id
export const getRecordExportFieldSelections = (
  field: RecordExportFieldMetadata,
): RecordExportSelection[] => {
  if (field.type === FieldMetadataType.RELATION) {
    return field.relation?.type === RelationType.MANY_TO_ONE
      ? toScalarSelections([
          computeRelationGqlFieldJoinColumnName({ name: field.name }),
        ])
      : [];
  }

  if (field.type === FieldMetadataType.MORPH_RELATION) {
    return toScalarSelections(
      (field.morphRelations ?? [])
        .filter(({ type }) => type === RelationType.MANY_TO_ONE)
        .map(({ sourceFieldMetadata, targetObjectMetadata }) =>
          computeMorphRelationGqlFieldJoinColumnName({
            fieldName: sourceFieldMetadata.name,
            relationType: RelationType.MANY_TO_ONE,
            targetObjectMetadataNameSingular: targetObjectMetadata.nameSingular,
            targetObjectMetadataNamePlural: targetObjectMetadata.namePlural,
          }),
        ),
    );
  }

  return [
    {
      fieldName: field.name,
      selections: toScalarSelections(
        Object.keys(SUB_FIELD_NAMES_BY_FIELD_TYPE[field.type] ?? {}),
      ),
    },
  ];
};
