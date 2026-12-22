import { EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import {
  addCurrentWorkspaceMemberExpressionField,
  getFieldMetadataFormulaEvaluation,
  isDefined,
  isQueryTimeFormulaFieldMetadata,
  isExpressionPreviousValuePath,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { buildCurrentWorkspaceMemberFieldMetadataItem } from '@/settings/data-model/fields/forms/formula/utils/buildCurrentWorkspaceMemberFieldMetadataItem';
import { type ValidationRuleEditorField } from '@/validation-rules/types/ValidationRuleEditorField';
import { buildValidationRuleEditorFields } from '@/validation-rules/utils/buildValidationRuleEditorFields';
import { buildValidationRuleFieldDescriptors } from '@/validation-rules/utils/buildValidationRuleFieldDescriptors';
import { RelationType } from '~/generated-metadata/graphql';

// One-to-many relations are read inside aggregates such as count(tasks)
const FORMULA_READABLE_RELATION_TYPES = [
  RelationType.MANY_TO_ONE,
  RelationType.ONE_TO_MANY,
];

type FormulaFieldEditorObject = Pick<
  EnrichedObjectMetadataItem,
  | 'id'
  | 'fields'
  | 'labelSingular'
  | 'icon'
  | 'nameSingular'
  | 'namePlural'
  | 'createdAt'
  | 'updatedAt'
  | 'universalIdentifier'
>;

export const buildFormulaFieldEditorInputs = ({
  objectMetadataItem,
  objectMetadataItems,
  fieldMetadataId,
}: {
  objectMetadataItem: FormulaFieldEditorObject;
  objectMetadataItems: FormulaFieldEditorObject[];
  fieldMetadataId?: string;
}): {
  fields: ExpressionFieldDescriptor[];
  editorFields: ValidationRuleEditorField[];
} => {
  const withStoredFieldsOnly = <TObject extends FormulaFieldEditorObject>(
    object: TObject,
  ): TObject => ({
    ...object,
    fields: object.fields.filter(
      (fieldMetadataItem) =>
        fieldMetadataItem.id !== fieldMetadataId &&
        !isQueryTimeFormulaFieldMetadata(fieldMetadataItem),
    ),
  });

  const storedObjectMetadataItem = withStoredFieldsOnly(objectMetadataItem);
  const storedObjectMetadataItems =
    objectMetadataItems.map(withStoredFieldsOnly);

  const formulaEvaluationByFieldName = new Map(
    storedObjectMetadataItem.fields.map((fieldMetadataItem) => [
      fieldMetadataItem.name,
      getFieldMetadataFormulaEvaluation(fieldMetadataItem),
    ]),
  );

  const workspaceMemberObjectMetadataItem = storedObjectMetadataItems.find(
    ({ universalIdentifier }) =>
      universalIdentifier ===
      STANDARD_OBJECTS.workspaceMember.universalIdentifier,
  );

  const fields = addCurrentWorkspaceMemberExpressionField({
    // A formula computed on save cannot read one computed in the background, so the compiler needs to tell them apart
    fields: buildValidationRuleFieldDescriptors({
      objectMetadataItem: storedObjectMetadataItem,
      objectMetadataItems: storedObjectMetadataItems,
      readableRelationTypes: FORMULA_READABLE_RELATION_TYPES,
    }).map((fieldDescriptor) => {
      const formulaEvaluation = formulaEvaluationByFieldName.get(
        fieldDescriptor.name,
      );

      return isDefined(formulaEvaluation)
        ? { ...fieldDescriptor, formulaEvaluation }
        : fieldDescriptor;
    }),
    workspaceMemberFields: isDefined(workspaceMemberObjectMetadataItem)
      ? buildValidationRuleFieldDescriptors({
          objectMetadataItem: workspaceMemberObjectMetadataItem,
          objectMetadataItems: [],
        })
      : undefined,
  });
  const isCurrentWorkspaceMemberReadable = fields.some(
    ({ universalIdentifier }) =>
      universalIdentifier ===
      EXPRESSION_CURRENT_WORKSPACE_MEMBER_FIELD_UNIVERSAL_IDENTIFIER,
  );
  const currentWorkspaceMemberFieldMetadataItems =
    isCurrentWorkspaceMemberReadable &&
    isDefined(workspaceMemberObjectMetadataItem)
      ? [
          buildCurrentWorkspaceMemberFieldMetadataItem({
            objectMetadataItem: storedObjectMetadataItem,
            workspaceMemberObjectMetadataItem,
          }),
        ]
      : [];

  return {
    fields,
    editorFields: buildValidationRuleEditorFields({
      objectMetadataItem: {
        ...storedObjectMetadataItem,
        fields: [
          ...storedObjectMetadataItem.fields,
          ...currentWorkspaceMemberFieldMetadataItems,
        ],
      },
      objectMetadataItems: storedObjectMetadataItems,
      readableRelationTypes: FORMULA_READABLE_RELATION_TYPES,
    }).filter(({ path }) => !isExpressionPreviousValuePath(path)),
  };
};
