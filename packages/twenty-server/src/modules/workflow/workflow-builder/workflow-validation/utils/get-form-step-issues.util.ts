import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { getUnknownObjectIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-unknown-object-issues.util';
import { type WorkflowFormAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getFormStepIssues = ({
  step,
  objectIdByNameSingular,
}: {
  step: WorkflowFormAction;
  objectIdByNameSingular: Record<string, string>;
}): WorkflowValidationIssue[] => {
  const stepLabel = step.name ?? step.id;
  const formFields = step.settings.input;

  if (formFields.length === 0) {
    return [
      {
        severity: 'error',
        code: 'MISSING_SETTING',
        message: `Form step "${stepLabel}" must have at least one field.`,
        userFriendlyMessage: msg`Form step "${stepLabel}" must have at least one field`,
        stepId: step.id,
        path: 'settings.input',
      },
    ];
  }

  const fieldNames = formFields.map(({ name }) => name);
  const issues: WorkflowValidationIssue[] = [];

  formFields.forEach(({ name, label, type, settings }, index) => {
    if (fieldNames.indexOf(name) !== index) {
      issues.push({
        severity: 'error',
        code: 'INVALID_SETTING_VALUE',
        message: `Form step "${stepLabel}" has several fields named "${name}": each name must be unique.`,
        userFriendlyMessage: msg`Form step "${stepLabel}" fields must have unique names, but several are named "${name}"`,
        stepId: step.id,
        path: `settings.input.${index}.name`,
      });
    }

    if (!isNonEmptyString(label)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_SETTING',
        message: `Form step "${stepLabel}" has no label for its field "${name}".`,
        userFriendlyMessage: msg`Form step "${stepLabel}" fields must have a defined label, but "${name}" has none`,
        stepId: step.id,
        path: `settings.input.${index}.label`,
      });
    }

    if (type !== 'RECORD') {
      return;
    }

    const objectName = settings?.objectName;
    const objectNamePath = `settings.input.${index}.settings.objectName`;

    if (!isNonEmptyString(objectName)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_SETTING',
        message: `Form step "${stepLabel}" has no object for its record field "${name}".`,
        userFriendlyMessage: msg`Form step "${stepLabel}" record fields must have an object, but "${name}" has none`,
        stepId: step.id,
        path: objectNamePath,
        hint: `Set ${objectNamePath} to the singular name of an object of this workspace, such as "company".`,
      });

      return;
    }

    issues.push(
      ...getUnknownObjectIssues({
        code: 'INVALID_SETTING_VALUE',
        objectName,
        targetedBy: `Form step "${stepLabel}" field "${name}"`,
        stepId: step.id,
        path: objectNamePath,
        userFriendlyMessage: msg`Form step "${stepLabel}" record fields must use an existing object, but "${name}" uses "${objectName}"`,
        objectIdByNameSingular,
      }),
    );
  });

  return issues;
};
