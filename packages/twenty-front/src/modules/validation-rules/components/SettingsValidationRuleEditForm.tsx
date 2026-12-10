import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconArchive, IconArchiveOff, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SettingsValidationRuleForm } from '@/validation-rules/components/SettingsValidationRuleForm';
import { SettingsValidationRulePageLayout } from '@/validation-rules/components/SettingsValidationRulePageLayout';
import { useNavigateToObjectValidationRules } from '@/validation-rules/hooks/useNavigateToObjectValidationRules';
import { useValidationRuleFields } from '@/validation-rules/hooks/useValidationRuleFields';
import { useValidationRuleFormState } from '@/validation-rules/hooks/useValidationRuleFormState';
import { useValidationRuleMutations } from '@/validation-rules/hooks/useValidationRuleMutations';
import { type ValidationRule } from '@/validation-rules/types/ValidationRule';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { buildValidationRuleSettingsFormAiIntegration } from '@/validation-rules/utils/buildValidationRuleSettingsFormAiIntegration';
import { getValidationRuleFormValues } from '@/validation-rules/utils/getValidationRuleFormValues';
import { getValidationRuleSaveErrorMessage } from '@/validation-rules/utils/getValidationRuleSaveErrorMessage';

const DELETE_VALIDATION_RULE_MODAL_ID = 'validation-rule-edit-delete';

const StyledDangerButtons = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type SettingsValidationRuleEditFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  validationRule: ValidationRule;
};

export const SettingsValidationRuleEditForm = ({
  objectMetadataItem,
  validationRule,
}: SettingsValidationRuleEditFormProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { openDialog, closeDialog } = useDialog();
  const { fields, editorFields } = useValidationRuleFields({
    objectMetadataItem,
  });
  const navigateToObjectValidationRules = useNavigateToObjectValidationRules({
    objectNamePlural: objectMetadataItem.namePlural,
  });
  const { updateValidationRule, deleteValidationRule, isSaving, isDeleting } =
    useValidationRuleMutations({ objectMetadataId: objectMetadataItem.id });

  const {
    values,
    formErrors,
    expressionEditorKey,
    handleChange,
    handleSettingsFormAiUpdate,
  } = useValidationRuleFormState({
    savedValues: getValidationRuleFormValues(validationRule),
    fields,
  });

  const updateRule = async ({
    update,
    successMessage,
  }: {
    update: Partial<ValidationRuleFormValues> & { isActive?: boolean };
    successMessage: string;
  }) => {
    try {
      await updateValidationRule({
        variables: { input: { id: validationRule.id, update } },
      });
      enqueueToast({ status: 'success', children: successMessage });
      navigateToObjectValidationRules();
    } catch (error) {
      enqueueToast({
        status: 'error',
        children:
          getValidationRuleSaveErrorMessage(error) ??
          t`Failed to update the rule.`,
      });
    }
  };

  const handleSave = () =>
    updateRule({ update: values, successMessage: t`Rule updated.` });

  const handleEnable = () =>
    updateRule({
      update: { ...values, isActive: true },
      successMessage: t`Rule enabled.`,
    });

  const handleDisable = () =>
    updateRule({
      update: { isActive: false },
      successMessage: t`Rule disabled.`,
    });

  const handleDelete = async () => {
    try {
      await deleteValidationRule({ variables: { id: validationRule.id } });
      enqueueToast({ status: 'success', children: t`Rule deleted.` });
      navigateToObjectValidationRules();
    } catch {
      enqueueToast({
        status: 'error',
        children: t`Failed to delete the rule.`,
      });
    } finally {
      closeDialog(DELETE_VALIDATION_RULE_MODAL_ID);
    }
  };

  return (
    <SettingsValidationRulePageLayout
      objectMetadataItem={objectMetadataItem}
      breadcrumbLabel={validationRule.name}
      stepLabel={t`Edit rule`}
      saveLabel={t`Save`}
      isSaveDisabled={isSaving || formErrors.length > 0}
      onSave={handleSave}
      floatingContent={
        <SettingsFormAi
          integration={buildValidationRuleSettingsFormAiIntegration({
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
      <Section.Root>
        <Section.Header
          title={t`Danger zone`}
          description={
            validationRule.isActive
              ? t`Disable the rule to stop checking records against it.`
              : t`This rule is disabled. Records are not checked against it.`
          }
        />
        <StyledDangerButtons>
          {validationRule.isActive ? (
            <Button
              startIcon={<IconArchive />}
              size="sm"
              variant="outline"
              disabled={isSaving}
              onClick={handleDisable}
            >{t`Disable`}</Button>
          ) : (
            <Button
              startIcon={<IconArchiveOff />}
              size="sm"
              variant="outline"
              disabled={isSaving || formErrors.length > 0}
              onClick={handleEnable}
            >{t`Enable`}</Button>
          )}
          <Button
            startIcon={<IconTrash />}
            size="sm"
            variant="outline"
            color="danger"
            disabled={isDeleting}
            onClick={() => openDialog(DELETE_VALIDATION_RULE_MODAL_ID)}
          >{t`Delete`}</Button>
        </StyledDangerButtons>
        <ConfirmationDialog
          dialogId={DELETE_VALIDATION_RULE_MODAL_ID}
          title={t`Delete this rule?`}
          subtitle={t`Records will no longer be checked against it. Existing records are not changed.`}
          confirmButtonText={t`Delete`}
          loading={isDeleting}
          onConfirmClick={handleDelete}
        />
      </Section.Root>
    </SettingsValidationRulePageLayout>
  );
};
