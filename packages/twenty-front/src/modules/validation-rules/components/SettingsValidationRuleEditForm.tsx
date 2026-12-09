import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { IconArchive, IconArchiveOff, IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';
import { v4 } from 'uuid';

import { SettingsFormAi } from '@/settings-form-ai/components/SettingsFormAi';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { SettingsValidationRuleForm } from '@/validation-rules/components/SettingsValidationRuleForm';
import { SettingsValidationRulePageLayout } from '@/validation-rules/components/SettingsValidationRulePageLayout';
import { useNavigateToObjectValidationRules } from '@/validation-rules/hooks/useNavigateToObjectValidationRules';
import { useValidationRuleFields } from '@/validation-rules/hooks/useValidationRuleFields';
import { useValidationRuleMutations } from '@/validation-rules/hooks/useValidationRuleMutations';
import { type ValidationRule } from '@/validation-rules/types/ValidationRule';
import { type ValidationRuleFormValues } from '@/validation-rules/types/ValidationRuleFormValues';
import { buildValidationRuleSettingsFormAiIntegration } from '@/validation-rules/utils/buildValidationRuleSettingsFormAiIntegration';
import { getValidationRuleFormEdits } from '@/validation-rules/utils/getValidationRuleFormEdits';
import { getValidationRuleFormErrors } from '@/validation-rules/utils/getValidationRuleFormErrors';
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

  const [editedValues, setEditedValues] = useState<
    Partial<ValidationRuleFormValues>
  >({});
  const [formKey, setFormKey] = useState(validationRule.expression);

  const serverFormValues = getValidationRuleFormValues(validationRule);
  const values: ValidationRuleFormValues = {
    ...serverFormValues,
    ...editedValues,
  };
  const formErrors = getValidationRuleFormErrors({ values, fields });

  if (
    !isDefined(editedValues.expression) &&
    formKey !== validationRule.expression
  ) {
    setFormKey(validationRule.expression);
  }

  const handleChange = (nextValues: ValidationRuleFormValues) =>
    setEditedValues(
      getValidationRuleFormEdits({
        formValues: nextValues,
        serverFormValues,
      }),
    );

  const handleSettingsFormAiUpdate = (
    update: Partial<ValidationRuleFormValues>,
  ) => {
    setEditedValues((currentEdits) =>
      getValidationRuleFormEdits({
        formValues: { ...serverFormValues, ...currentEdits, ...update },
        serverFormValues,
      }),
    );

    if (isDefined(update.expression)) {
      setFormKey(v4());
    }
  };

  const handleSave = async () => {
    try {
      await updateValidationRule({
        variables: {
          input: {
            id: validationRule.id,
            update: { ...values, isActive: true },
          },
        },
      });
      enqueueToast({
        status: 'success',
        children: validationRule.isActive
          ? t`Rule updated.`
          : t`Rule activated.`,
      });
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

  const handleToggleActive = async () => {
    const isActive = !validationRule.isActive;

    try {
      await updateValidationRule({
        variables: { input: { id: validationRule.id, update: { isActive } } },
      });
      enqueueToast({
        status: 'success',
        children: isActive ? t`Rule enabled.` : t`Rule disabled.`,
      });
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
      saveLabel={validationRule.isActive ? t`Save` : t`Activate`}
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
        expressionEditorKey={formKey}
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
          <Button
            startIcon={
              validationRule.isActive ? <IconArchive /> : <IconArchiveOff />
            }
            size="sm"
            variant="outline"
            disabled={isSaving}
            onClick={handleToggleActive}
          >
            {validationRule.isActive ? t`Disable` : t`Enable`}
          </Button>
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
