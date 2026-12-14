import { t } from '@lingui/core/macro';
import { isString } from '@sniptt/guards';
import { type SettingsFormAiForm } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type ValidationRuleFormError } from '@/validation-rules/types/ValidationRuleFormError';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { getValidationRuleErrorFields } from '@/validation-rules/utils/getValidationRuleErrorFields';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

const toValidationRuleFormValuesUpdate = (
  update: SettingsFormAiForm['values'],
): Partial<ValidationRuleFormValues> => ({
  ...(isString(update.name) && { name: update.name }),
  ...('description' in update && {
    description: isString(update.description) ? update.description : null,
  }),
  ...(isString(update.icon) && { icon: update.icon }),
  ...(isString(update.expression) && { expression: update.expression }),
  ...(isString(update.message) && { message: update.message }),
  ...('errorFieldMetadataId' in update && {
    errorFieldMetadataId: isString(update.errorFieldMetadataId)
      ? update.errorFieldMetadataId
      : null,
  }),
});

export const buildValidationRuleSettingsFormAiIntegration = ({
  objectMetadataItem,
  values,
  validationErrors,
  onUpdate,
}: {
  objectMetadataItem: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelSingular' | 'fields'
  >;
  values: Pick<
    ValidationRuleFormValues,
    | 'name'
    | 'description'
    | 'icon'
    | 'expression'
    | 'message'
    | 'errorFieldMetadataId'
  >;
  validationErrors: ValidationRuleFormError[];
  onUpdate: (update: Partial<ValidationRuleFormValues>) => void;
}): SettingsFormAiIntegration => {
  const objectLabel = objectMetadataItem.labelSingular.toLowerCase();

  return {
    formType: SettingsFormAiFormType.VALIDATION_RULE,
    examplePrompt: t`Every ${objectLabel} needs a name`,
    editableFields: [
      { name: 'name', label: t`Name`, type: 'TEXT', isNullable: false },
      {
        name: 'description',
        label: t`Description`,
        type: 'TEXT',
        isNullable: true,
      },
      { name: 'icon', label: t`Icon`, type: 'ICON', isNullable: false },
      {
        name: 'expression',
        label: t`Condition`,
        description: doNotTranslate(
          'Must be true for a record to be saved. A write that makes it false is rejected.',
        ),
        type: 'TEXT',
        isNullable: false,
      },
      {
        name: 'message',
        label: t`Message`,
        description: doNotTranslate(
          'What people see when the condition is false.',
        ),
        type: 'TEXT',
        isNullable: false,
      },
      {
        name: 'errorFieldMetadataId',
        label: t`Show on`,
        description: doNotTranslate(
          'Field the message shows on; null shows it on the whole record.',
        ),
        type: 'SELECT',
        isNullable: true,
        options: getValidationRuleErrorFields({
          objectMetadataItem,
          errorFieldMetadataId: values.errorFieldMetadataId,
        }).map(({ id, label }) => ({ value: id, label })),
      },
    ],
    values: {
      name: values.name,
      description: values.description,
      icon: values.icon,
      expression: values.expression,
      message: values.message,
      errorFieldMetadataId: values.errorFieldMetadataId,
    },
    validationErrors,
    context: {
      object: {
        nameSingular: objectMetadataItem.nameSingular,
        label: objectMetadataItem.labelSingular,
      },
      fields: objectMetadataItem.fields
        .filter((field) => field.isActive && !field.isSystem)
        .map(({ name, label, type }) => ({ name, label, type })),
    },
    onUpdate: (update) => onUpdate(toValidationRuleFormValuesUpdate(update)),
  };
};
