import { isNonEmptyString } from '@sniptt/guards';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowFormAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getFormStepIssues = ({
  step,
}: {
  step: WorkflowFormAction;
}): WorkflowValidationIssue[] => {
  const stepLabel = step.name ?? step.id;
  const formFields = step.settings.input;

  if (formFields.length === 0) {
    return [
      {
        severity: 'error',
        code: 'FORM_HAS_NO_FIELDS',
        message: `Form step "${stepLabel}" must have at least one field.`,
        stepId: step.id,
      },
    ];
  }

  const fieldNames = formFields.map(({ name }) => name);
  const duplicateFieldNames = new Set(
    fieldNames.filter((name, index) => fieldNames.indexOf(name) !== index),
  );

  return [
    ...[...duplicateFieldNames].map((name): WorkflowValidationIssue => ({
      severity: 'error',
      code: 'FORM_DUPLICATE_FIELD_NAME',
      message: `Form step "${stepLabel}" has several fields named "${name}": each name must be unique.`,
      stepId: step.id,
    })),
    ...formFields
      .filter(({ label }) => !isNonEmptyString(label))
      .map(({ name }): WorkflowValidationIssue => ({
        severity: 'error',
        code: 'FORM_FIELD_MISSING_LABEL',
        message: `Form step "${stepLabel}" has no label for its field "${name}".`,
        stepId: step.id,
      })),
  ];
};
