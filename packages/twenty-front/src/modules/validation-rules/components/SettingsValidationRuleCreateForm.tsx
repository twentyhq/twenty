import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';

import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { SettingsValidationRuleForm } from '@/validation-rules/components/SettingsValidationRuleForm';
import { SettingsValidationRulePageLayout } from '@/validation-rules/components/SettingsValidationRulePageLayout';
import { NEW_VALIDATION_RULE_FORM_VALUES } from '@/validation-rules/constants/NewValidationRuleFormValues';
import { useNavigateToObjectValidationRules } from '@/validation-rules/hooks/useNavigateToObjectValidationRules';
import { useValidationRuleFields } from '@/validation-rules/hooks/useValidationRuleFields';
import { useValidationRuleFormState } from '@/validation-rules/hooks/useValidationRuleFormState';
import { useValidationRuleMutations } from '@/validation-rules/hooks/useValidationRuleMutations';
import { buildValidationRuleSettingsFormAiIntegration } from '@/validation-rules/utils/buildValidationRuleSettingsFormAiIntegration';
import { getValidationRuleSaveErrorMessage } from '@/validation-rules/utils/getValidationRuleSaveErrorMessage';

type SettingsValidationRuleCreateFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};

export const SettingsValidationRuleCreateForm = ({
  objectMetadataItem,
}: SettingsValidationRuleCreateFormProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { fields, editorFields } = useValidationRuleFields({
    objectMetadataItem,
  });
  const navigateToObjectValidationRules = useNavigateToObjectValidationRules({
    objectNamePlural: objectMetadataItem.namePlural,
  });
  const { createValidationRule, isSaving } = useValidationRuleMutations({
    objectMetadataId: objectMetadataItem.id,
  });
  const {
    values,
    formErrors,
    expressionEditorKey,
    handleChange,
    handleSettingsFormAiUpdate,
  } = useValidationRuleFormState({
    savedValues: NEW_VALIDATION_RULE_FORM_VALUES,
    fields,
  });

  const handleSave = async () => {
    try {
      await createValidationRule({
        variables: {
          input: {
            ...values,
            objectMetadataId: objectMetadataItem.id,
            isActive: true,
          },
        },
      });
      enqueueToast({ status: 'success', children: t`Rule created.` });
      navigateToObjectValidationRules();
    } catch (error) {
      enqueueToast({
        status: 'error',
        children:
          getValidationRuleSaveErrorMessage(error) ??
          t`Failed to create the rule.`,
      });
    }
  };

  return (
    <SettingsValidationRulePageLayout
      objectMetadataItem={objectMetadataItem}
      breadcrumbLabel={t`New rule`}
      stepLabel={t`New rule`}
      saveLabel={t`Save`}
      isSaveDisabled={isSaving || formErrors.length > 0}
      onSave={handleSave}
      floatingContent={
        <SettingsFormAi
          integration={buildValidationRuleSettingsFormAiIntegration({
            isNewRule: true,
            objectMetadataItem,
            values,
            validationErrors: formErrors,
            onUpdate: handleSettingsFormAiUpdate,
          })}
        />
      }
    >
      <SettingsValidationRuleForm
        expressionEditorKey={expressionEditorKey}
        objectMetadataItem={objectMetadataItem}
        fields={fields}
        editorFields={editorFields}
        values={values}
        onChange={handleChange}
      />
    </SettingsValidationRulePageLayout>
  );
};
