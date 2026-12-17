import { t } from '@lingui/core/macro';
import {
  isDefined,
  isFieldMetadataOptionActive,
  isFormulaFieldMetadataType,
} from 'twenty-shared/utils';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import {
  type FieldMetadataItem,
  type FieldMetadataItemOption,
} from '@/object-metadata/types/FieldMetadataItem';
import { isObjectMetadataEligibleAsRelationTarget } from '@/object-metadata/utils/isObjectMetadataEligibleAsRelationTarget';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { SETTINGS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/constants/SettingsFieldFormDefinition';
import { type SettingsDataModelFieldFormulaFormValues } from '@/settings/data-model/fields/forms/formula/components/SettingsDataModelFieldFormulaForm';
import { type SettingsDataModelFieldMorphRelationFormValues } from '@/settings/data-model/fields/forms/morph-relation/components/SettingsDataModelFieldRelationForm';
import { convertSettingsFormAiListToSelectOptions } from '@/settings/data-model/fields/forms/select/utils/convertSettingsFormAiListToSelectOptions';
import { type SettingsFieldForm } from '@/settings/data-model/fields/forms/types/SettingsFieldForm';
import {
  buildFieldTypeSettingsFormAiIntegration,
  type FieldTypeSettingsFormAiValues,
} from '@/settings/data-model/fields/forms/utils/buildFieldTypeSettingsFormAiIntegration';
import { isFieldLabelEditable } from '@/settings/data-model/fields/forms/utils/isFieldLabelEditable';
import { isSelectOptionDefaultValue } from '@/settings/data-model/utils/isSelectOptionDefaultValue';
import {
  FieldMetadataType,
  SettingsFormAiFormType,
} from '~/generated-metadata/graphql';

type FieldBaseSettingsFormAiValues = {
  label: string;
  icon: string | null;
  description?: string | null;
};

type FieldSelectSettingsFormAiValues = {
  options?: FieldMetadataItemOption[];
};

type FieldFormulaSettingsFormAiValues = Pick<
  SettingsDataModelFieldFormulaFormValues,
  'formula' | 'formulaCurrencyCode'
>;

type FieldRelationSettingsFormAiValues = Partial<
  Pick<
    SettingsDataModelFieldMorphRelationFormValues,
    | 'relationType'
    | 'morphRelationObjectMetadataIds'
    | 'targetFieldLabel'
    | 'iconOnDestination'
  >
>;

export type FieldSettingsFormAiValues = FieldBaseSettingsFormAiValues &
  FieldSelectSettingsFormAiValues &
  FieldFormulaSettingsFormAiValues &
  FieldRelationSettingsFormAiValues &
  FieldTypeSettingsFormAiValues;

type ExistingFieldMetadataItem = Pick<
  FieldMetadataItem,
  'id' | 'name' | 'options'
> & { isCustom: boolean };

type WorkspaceObjectMetadataItem = Pick<
  EnrichedObjectMetadataItem,
  'id' | 'labelSingular' | 'isRemote'
>;

const SELECT_FIELD_TYPES: FieldMetadataType[] = [
  FieldMetadataType.SELECT,
  FieldMetadataType.MULTI_SELECT,
];

export const buildFieldSettingsFormAiIntegration = ({
  objectMetadataItem,
  objectMetadataItems,
  existingFieldMetadataItem,
  fieldType,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
  objectMetadataItems: WorkspaceObjectMetadataItem[];
  existingFieldMetadataItem?: ExistingFieldMetadataItem;
  fieldType: FieldMetadataType;
  values: FieldSettingsFormAiValues;
  validationErrors: SettingsFormAiIntegration['validationErrors'];
  onUpdate: (update: Partial<FieldSettingsFormAiValues>) => void;
}): SettingsFormAiIntegration => {
  const isNewField = !isDefined(existingFieldMetadataItem);
  const isLabelEditable =
    isNewField ||
    isFieldLabelEditable({
      isCustomField: existingFieldMetadataItem.isCustom,
      fieldType,
    });
  const currentOptions = SELECT_FIELD_TYPES.includes(fieldType)
    ? values.options
    : undefined;
  const isDefaultOptionValue = (
    optionValue: FieldMetadataItemOption['value'],
  ) =>
    isSelectOptionDefaultValue(optionValue, {
      type: fieldType,
      defaultValue: values.defaultValue,
    });
  const savedOptionIds = new Set(
    existingFieldMetadataItem?.options?.map(({ id }) => id),
  );
  const referencedOptionIds = new Set(
    (currentOptions ?? [])
      .filter(
        ({ id, value }) =>
          savedOptionIds.has(id) || isDefaultOptionValue(value),
      )
      .map(({ id }) => id),
  );
  const activeOptions = (currentOptions ?? []).filter(
    isFieldMetadataOptionActive,
  );
  const hasFormula =
    isFormulaFieldMetadataType(fieldType) &&
    (isNewField || existingFieldMetadataItem.isCustom);
  const hasRelation =
    isNewField && fieldType === FieldMetadataType.MORPH_RELATION;
  const relationTargetObjectMetadataItems = hasRelation
    ? objectMetadataItems.filter(isObjectMetadataEligibleAsRelationTarget)
    : [];
  const targetObjectMetadataIds = values.morphRelationObjectMetadataIds ?? [];
  const isTargetObjectEditable =
    hasRelation && targetObjectMetadataIds.length <= 1;
  const integration = {
    formType: SettingsFormAiFormType.FIELD,
    examplePrompt: isNewField
      ? t`What should this field hold?`
      : t`What should change on this field?`,
    validationErrors,
    context: {
      object: {
        nameSingular: objectMetadataItem.nameSingular,
        label: objectMetadataItem.labelSingular,
      },
      fieldType,
      existingFieldName: existingFieldMetadataItem?.name,
      otherFields: objectMetadataItem.fields
        .filter(({ id }) => id !== existingFieldMetadataItem?.id)
        .map(({ name, label, type }) => ({ name, label, type })),
    },
  };

  const fieldIntegration = buildSettingsFormAiIntegration<SettingsFieldForm>({
    ...integration,
    definition: SETTINGS_FIELD_FORM_DEFINITION,
    form: {
      values: {
        ...values,
        options: activeOptions.map(({ id, label, value, color }) => ({
          label,
          ...(referencedOptionIds.has(id) && { value }),
          color,
        })),
        targetObject: targetObjectMetadataIds[0],
      },
      fieldType,
      activeOptions,
      relationTargetObjectMetadataItems,
      isNewField,
      isLabelEditable,
      hasOptions: isDefined(currentOptions),
      hasFormula,
      hasRelation,
      isTargetObjectEditable,
    },
    onUpdate: ({ options, targetObject, ...fieldUpdate }) => {
      const targetObjectMetadataItem = relationTargetObjectMetadataItems.find(
        ({ id }) => id === targetObject,
      );

      onUpdate({
        ...fieldUpdate,
        ...(isDefined(options) &&
          isDefined(currentOptions) && {
            options: convertSettingsFormAiListToSelectOptions({
              items: options,
              currentOptions,
              nonRemovableOptionIds: referencedOptionIds,
              isDefaultOptionValue,
            }),
          }),
        ...(isDefined(targetObjectMetadataItem) && {
          morphRelationObjectMetadataIds: [targetObjectMetadataItem.id],
        }),
      });
    },
  });
  const fieldTypeIntegration = buildFieldTypeSettingsFormAiIntegration({
    ...integration,
    fieldType,
    values,
    onUpdate,
  });

  if (!isDefined(fieldTypeIntegration)) {
    return fieldIntegration;
  }

  return {
    ...integration,
    editableFields: [
      ...fieldIntegration.editableFields,
      ...fieldTypeIntegration.editableFields,
    ],
    values: { ...fieldIntegration.values, ...fieldTypeIntegration.values },
    isValueAccepted: (fieldName, update) =>
      [fieldIntegration, fieldTypeIntegration].some((formIntegration) =>
        formIntegration.isValueAccepted?.(fieldName, update),
      ),
    onUpdate: (update) => {
      fieldIntegration.onUpdate(update);
      fieldTypeIntegration.onUpdate(update);
    },
  };
};
