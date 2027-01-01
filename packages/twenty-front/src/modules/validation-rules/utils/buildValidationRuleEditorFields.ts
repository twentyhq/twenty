import { t } from '@lingui/core/macro';
import { FieldMetadataType } from 'twenty-shared/types';
import { EXPRESSION_PREVIOUS_VARIABLE_NAME } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { type ValidationRuleEditorObject } from '@/validation-rules/types/ValidationRuleEditorObject';
import { buildValidationRuleRelationEditorFields } from '@/validation-rules/utils/buildValidationRuleRelationEditorFields';
import { buildValidationRuleScalarEditorFields } from '@/validation-rules/utils/buildValidationRuleScalarEditorFields';
import { RelationType } from '~/generated-metadata/graphql';

const buildCurrentValueEditorFields = ({
  objectMetadataItem,
  objectMetadataItems,
  readableRelationTypes,
}: {
  objectMetadataItem: ValidationRuleEditorObject;
  objectMetadataItems: ValidationRuleEditorObject[];
  readableRelationTypes: RelationType[];
}): ValidationRuleEditorField[] =>
  objectMetadataItem.fields
    .filter((fieldMetadataItem) => fieldMetadataItem.isActive)
    .flatMap((fieldMetadataItem) => {
      if (fieldMetadataItem.type === FieldMetadataType.MORPH_RELATION) {
        return [];
      }

      if (fieldMetadataItem.type !== FieldMetadataType.RELATION) {
        return buildValidationRuleScalarEditorFields({
          fieldMetadataItem,
          objectMetadataItem,
          pathPrefix: '',
          parentLabel: null,
          readsRelatedRecord: false,
        });
      }

      const relation = fieldMetadataItem.relation;

      if (
        !isDefined(relation) ||
        !readableRelationTypes.includes(relation.type)
      ) {
        return [];
      }

      return buildValidationRuleRelationEditorFields({
        relation: fieldMetadataItem,
        objectMetadataItem,
        targetObjectMetadataItem: objectMetadataItems.find(
          (candidate) => candidate.id === relation.targetObjectMetadata.id,
        ),
      });
    });

const buildPreviousValueEditorField = (
  field: ValidationRuleEditorField,
): ValidationRuleEditorField => {
  const previousLabel = t`Previous`;

  return {
    ...field,
    path: `${EXPRESSION_PREVIOUS_VARIABLE_NAME}.${field.path}`,
    parentLabel: isDefined(field.parentLabel)
      ? `${previousLabel} › ${field.parentLabel}`
      : previousLabel,
  };
};

export const buildValidationRuleEditorFields = ({
  objectMetadataItem,
  objectMetadataItems,
  readableRelationTypes = [RelationType.MANY_TO_ONE],
}: {
  objectMetadataItem: ValidationRuleEditorObject;
  objectMetadataItems: ValidationRuleEditorObject[];
  readableRelationTypes?: RelationType[];
}): ValidationRuleEditorField[] => {
  const currentValueFields = buildCurrentValueEditorFields({
    objectMetadataItem,
    objectMetadataItems,
    readableRelationTypes,
  });

  const previousValueFields = currentValueFields
    .filter((field) => !field.readsRelatedRecord)
    .map(buildPreviousValueEditorField);

  return [...currentValueFields, ...previousValueFields];
};
