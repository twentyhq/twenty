import { t } from '@lingui/core/macro';

import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { buildSettingsFormAiIntegration } from '@/settings-form-ai/utils/buildSettingsFormAiIntegration';
import { VALIDATION_RULE_FORM_DEFINITION } from '@/validation-rules/constants/ValidationRuleFormDefinition';
import { type ValidationRuleForm } from '@/validation-rules/types/ValidationRuleForm';
import { type ValidationRuleFormError } from '@/validation-rules/types/ValidationRuleFormError';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { SettingsFormAiFormType } from '~/generated-metadata/graphql';

export const buildValidationRuleSettingsFormAiIntegration = ({
  isNewRule,
  objectMetadataItem,
  values,
  validationErrors,
  onUpdate,
}: ValidationRuleForm & {
  isNewRule: boolean;
  validationErrors: ValidationRuleFormError[];
  onUpdate: (update: Partial<ValidationRuleFormValues>) => void;
}): SettingsFormAiIntegration => {
  const objectLabel = objectMetadataItem.labelSingular.toLowerCase();

  return buildSettingsFormAiIntegration<ValidationRuleForm>({
    definition: VALIDATION_RULE_FORM_DEFINITION,
    form: { values, objectMetadataItem },
    formType: SettingsFormAiFormType.VALIDATION_RULE,
    examplePrompt: isNewRule
      ? t`Every ${objectLabel} needs a name`
      : t`What should change on this rule?`,
    validationErrors,
    context: {
      isNewRule,
      object: {
        nameSingular: objectMetadataItem.nameSingular,
        label: objectMetadataItem.labelSingular,
      },
      fields: objectMetadataItem.fields
        .filter((field) => field.isActive && !field.isSystem)
        .map(({ name, label, type }) => ({ name, label, type })),
    },
    onUpdate,
  });
};
