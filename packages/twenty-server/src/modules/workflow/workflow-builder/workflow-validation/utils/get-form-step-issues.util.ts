import { msg } from '@lingui/core/macro';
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
        code: 'MISSING_SETTING',
        message: `Form step "${stepLabel}" must have at least one field.`,
        userFriendlyMessage: msg`Form action "${stepLabel}" must have at least one field`,
        stepId: step.id,
        path: 'settings.input',
      },
    ];
  }

  const fieldNames = formFields.map(({ name }) => name);
  const issues: WorkflowValidationIssue[] = [];

  formFields.forEach(({ name, label }, index) => {
    if (fieldNames.indexOf(name) !== index) {
      issues.push({
        severity: 'error',
        code: 'INVALID_SETTING_VALUE',
        message: `Form step "${stepLabel}" has several fields named "${name}": each name must be unique.`,
        userFriendlyMessage: msg`Form action "${stepLabel}" fields must have unique names, but several are named "${name}"`,
        stepId: step.id,
        path: `settings.input.${index}.name`,
      });
    }

    if (!isNonEmptyString(label)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_SETTING',
        message: `Form step "${stepLabel}" has no label for its field "${name}".`,
        userFriendlyMessage: msg`Form action "${stepLabel}" fields must have a defined label, but "${name}" has none`,
        stepId: step.id,
        path: `settings.input.${index}.label`,
      });
    }
  });

  return issues;
};
