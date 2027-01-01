import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { isManyToOneRelationField } from '@/object-metadata/utils/isManyToOneRelationField';
import { isCompositeFieldType } from '@/object-record/object-filter-dropdown/utils/isCompositeFieldType';
import { isFieldAvatarValue } from '@/object-record/record-field/ui/types/guards/isFieldAvatarValue';
import { isFieldMorphRelation } from '@/object-record/record-field/ui/types/guards/isFieldMorphRelation';
import { type FieldFilesValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { isSystemSearchVectorField } from '@/object-record/utils/isSystemSearchVectorField';
import { removeTypenames } from '~/utils/removeTypenames';
import {
  computeMorphRelationGqlFieldName,
  computeRelationGqlFieldJoinColumnName,
  isDefined,
  isFormulaFieldMetadata,
} from 'twenty-shared/utils';
import { doNotTranslate } from 'twenty-shared/i18n';
import { FieldMetadataType, RelationType } from '~/generated-metadata/graphql';

export const sanitizeRecordInput = ({
  objectMetadataItem,
  recordInput,
}: {
  objectMetadataItem: EnrichedObjectMetadataItem;
  recordInput: Partial<ObjectRecord>;
}) => {
  const filteredResultRecord = Object.fromEntries(
    Object.entries(recordInput)
      .map<[string, unknown] | undefined>(([fieldName, fieldValue]) => {
        if (isSystemSearchVectorField(fieldName)) {
          return undefined;
        }

        const fieldMetadataItem = objectMetadataItem.fields.find(
          (field) => field.name === fieldName,
        );
        const potentialJoinColumnNameFieldMetadataItem =
          objectMetadataItem.fields.find(
            (field) =>
              field.type === FieldMetadataType.RELATION &&
              computeRelationGqlFieldJoinColumnName({ name: field.name }) ===
                fieldName,
          );
        const potentialMorphRelationJoinColumnNameFieldMetadataItem =
          objectMetadataItem.fields.find((field) => {
            if (!isFieldMorphRelation(field)) {
              return false;
            }
            return field.morphRelations?.some((morphRelation) => {
              const computedFieldName = computeMorphRelationGqlFieldName({
                fieldName: field.name,
                relationType: morphRelation.type,
                targetObjectMetadataNameSingular:
                  morphRelation.targetObjectMetadata.nameSingular,
                targetObjectMetadataNamePlural:
                  morphRelation.targetObjectMetadata.namePlural,
              });
              return (
                computedFieldName ===
                fieldName.replace(doNotTranslate('Id'), '')
              );
            });
          });

        if (
          !isDefined(fieldMetadataItem) &&
          !isDefined(potentialJoinColumnNameFieldMetadataItem) &&
          !isDefined(potentialMorphRelationJoinColumnNameFieldMetadataItem)
        ) {
          return undefined;
        }

        if (
          isDefined(fieldMetadataItem?.isNullable) &&
          !fieldMetadataItem.isNullable &&
          fieldValue == null
        ) {
          return undefined;
        }

        if (
          isDefined(fieldMetadataItem) &&
          isFormulaFieldMetadata(fieldMetadataItem)
        ) {
          return undefined;
        }

        if (
          isDefined(fieldMetadataItem) &&
          isManyToOneRelationField(fieldMetadataItem) &&
          !isDefined(recordInput[fieldMetadataItem.name]?.connect?.where) &&
          !isDefined(recordInput[fieldMetadataItem.name]?.create)
        ) {
          return undefined;
        }

        if (
          isDefined(fieldMetadataItem) &&
          fieldMetadataItem.type === FieldMetadataType.RELATION &&
          fieldMetadataItem.relation?.type === RelationType.ONE_TO_MANY
        ) {
          return undefined;
        }

        if (
          isDefined(fieldMetadataItem) &&
          fieldMetadataItem.type === FieldMetadataType.FILES &&
          Array.isArray(fieldValue)
        ) {
          const cleanedFiles = fieldValue.map(
            (file: Pick<FieldFilesValue, 'fileId' | 'label'>) => ({
              fileId: file.fileId,
              label: file.label,
            }),
          );
          return [fieldName, cleanedFiles];
        }

        if (
          isDefined(fieldMetadataItem) &&
          (fieldMetadataItem.type === FieldMetadataType.AVATAR ||
            fieldMetadataItem.type === FieldMetadataType.ICON) &&
          isFieldAvatarValue(fieldValue)
        ) {
          return [
            fieldName,
            {
              ...removeTypenames(fieldValue),
              files:
                fieldValue.files?.map(({ fileId, label }) => ({
                  fileId,
                  label,
                })) ?? null,
            },
          ];
        }

        if (
          isDefined(fieldMetadataItem) &&
          isCompositeFieldType(fieldMetadataItem.type)
        ) {
          return [fieldName, removeTypenames(fieldValue)];
        }

        // TODO: validate fieldValue against the field type, including composite structures
        return [fieldName, fieldValue];
      })
      .filter(isDefined),
  );
  return filteredResultRecord;
};
