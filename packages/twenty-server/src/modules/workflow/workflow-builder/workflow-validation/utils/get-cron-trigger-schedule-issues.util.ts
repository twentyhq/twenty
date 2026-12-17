import { isNonEmptyString } from '@sniptt/guards';
import { type WorkflowValidationIssue } from 'twenty-shared/workflow';

import { WorkflowTriggerException } from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import { type WorkflowCronTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { computeCronPatternFromSchedule } from 'src/modules/workflow/workflow-trigger/utils/compute-cron-pattern-from-schedule';

const getCronPatternProblem = (
  trigger: WorkflowCronTrigger,
): string | undefined => {
  try {
    return isNonEmptyString(computeCronPatternFromSchedule(trigger))
      ? undefined
      : 'No pattern provided in CUSTOM cron trigger';
  } catch (error) {
    if (!(error instanceof WorkflowTriggerException)) {
      throw error;
    }

    return error.message;
  }
};

export const getCronTriggerScheduleIssues = ({
  trigger,
}: {
  trigger: WorkflowCronTrigger;
}): WorkflowValidationIssue[] => {
  const problem = getCronPatternProblem(trigger);

  return isNonEmptyString(problem)
    ? [{ severity: 'error', code: 'CRON_INVALID_PATTERN', message: problem }]
    : [];
};
