import { isNonEmptyString } from '@sniptt/guards';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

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
    ? [
        {
          severity: 'error',
          code: 'INVALID_SETTING_VALUE',
          message: problem,
          stepId: TRIGGER_STEP_ID,
          path:
            trigger.settings.type === 'CUSTOM'
              ? 'settings.pattern'
              : 'settings.schedule',
        },
      ]
    : [];
};
