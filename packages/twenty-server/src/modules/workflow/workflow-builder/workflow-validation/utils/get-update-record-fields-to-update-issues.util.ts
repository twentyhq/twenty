import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { type WorkflowUpdateRecordAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

export const getUpdateRecordFieldsToUpdateIssues = ({
  step,
}: {
  step: WorkflowUpdateRecordAction;
}): WorkflowValidationIssue[] =>
  step.settings.input.fieldsToUpdate?.length !== 0
    ? []
    : [
        {
          severity: 'error',
          code: 'UPDATE_RECORD_MISSING_FIELDS_TO_UPDATE',
          message: `Step "${step.name ?? step.id}" has no field to update: list the fields to write in settings.input.fieldsToUpdate, with their values in objectRecord.`,
          stepId: step.id,
        },
      ];
