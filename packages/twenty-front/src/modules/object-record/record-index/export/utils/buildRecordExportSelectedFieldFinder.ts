import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getRecordExportSubFieldLabels } from '@/object-record/record-index/export/utils/getRecordExportSubFieldLabels';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  computeMorphRelationGqlFieldJoinColumnName,
  computeRelationGqlFieldJoinColumnName,
  findById,
  isDefined,
  type RecordExportSelectedField,
  type RecordExportSelectedFieldFinder,
} from 'twenty-shared/utils';

type JoinColumn = Omit<
  Extract<RecordExportSelectedField, { kind: 'joinColumn' }>,
  'kind'
>;

// Each many-to-one target of a relation exports its id under its own join column
const findJoinColumns = ({
  fieldMetadataItem,
  objectMetadataItems,
}: {
  fieldMetadataItem: FieldMetadataItem;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'labelSingular'
  >[];
}): Record<string, JoinColumn> => {
  if (fieldMetadataItem.type === FieldMetadataType.RELATION) {
    return fieldMetadataItem.relation?.type === RelationType.MANY_TO_ONE
      ? {
          [computeRelationGqlFieldJoinColumnName(fieldMetadataItem)]: {
            relationFieldLabel: fieldMetadataItem.label,
          },
        }
      : {};
  }

  if (fieldMetadataItem.type !== FieldMetadataType.MORPH_RELATION) {
    return {};
  }

  return Object.fromEntries(
    (fieldMetadataItem.morphRelations ?? [])
      .filter(
        (morphRelation) => morphRelation.type === RelationType.MANY_TO_ONE,
      )
      .map((morphRelation) => {
        const morphTargetLabelSingular =
          objectMetadataItems.find(
            findById(morphRelation.targetObjectMetadata.id),
          )?.labelSingular ?? morphRelation.targetObjectMetadata.nameSingular;

        return [
          computeMorphRelationGqlFieldJoinColumnName({
            fieldName: fieldMetadataItem.name,
            relationType: morphRelation.type,
            targetObjectMetadataNameSingular:
              morphRelation.targetObjectMetadata.nameSingular,
            targetObjectMetadataNamePlural:
              morphRelation.targetObjectMetadata.namePlural,
          }),
          {
            relationFieldLabel: fieldMetadataItem.label,
            morphTargetLabelSingular,
          },
        ];
      }),
  );
};

export const buildRecordExportSelectedFieldFinder = ({
  objectMetadataItem,
  objectMetadataItems,
}: {
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'fields'>;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'id' | 'labelSingular' | 'fields'
  >[];
}): RecordExportSelectedFieldFinder => {
  const activeFields = objectMetadataItem.fields.filter(
    (fieldMetadataItem) => fieldMetadataItem.isActive,
  );
  const joinColumns = activeFields.reduce<Record<string, JoinColumn>>(
    (joinColumnsByName, fieldMetadataItem) => ({
      ...joinColumnsByName,
      ...findJoinColumns({ fieldMetadataItem, objectMetadataItems }),
    }),
    {},
  );

  return (gqlFieldName): RecordExportSelectedField | undefined => {
    const joinColumn = joinColumns[gqlFieldName];

    if (isDefined(joinColumn)) {
      return { kind: 'joinColumn', ...joinColumn };
    }

    const fieldMetadataItem = activeFields.find(
      ({ name }) => name === gqlFieldName,
    );

    if (!isDefined(fieldMetadataItem)) {
      return undefined;
    }

    if (
      fieldMetadataItem.type !== FieldMetadataType.RELATION &&
      fieldMetadataItem.type !== FieldMetadataType.MORPH_RELATION
    ) {
      return {
        kind: 'field',
        name: fieldMetadataItem.name,
        label: fieldMetadataItem.label,
        type: fieldMetadataItem.type,
        subFieldLabels: getRecordExportSubFieldLabels(fieldMetadataItem.type),
      };
    }

    const targetObjectMetadataItem = objectMetadataItems.find(
      findById(fieldMetadataItem.relation?.targetObjectMetadata.id ?? ''),
    );

    if (
      fieldMetadataItem.type !== FieldMetadataType.RELATION ||
      fieldMetadataItem.relation?.type !== RelationType.MANY_TO_ONE ||
      !isDefined(targetObjectMetadataItem)
    ) {
      return { kind: 'unsupported', label: fieldMetadataItem.label };
    }

    return {
      kind: 'manyToOneRelation',
      name: fieldMetadataItem.name,
      label: fieldMetadataItem.label,
      findTargetField: buildRecordExportSelectedFieldFinder({
        objectMetadataItem: targetObjectMetadataItem,
        objectMetadataItems,
      }),
    };
  };
};
