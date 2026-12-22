import { msg } from '@lingui/core/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import {
  TRIGGER_STEP_ID,
  type WorkflowValidationIssue,
} from 'twenty-shared/workflow';

import { WorkflowTriggerException } from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import { type WorkflowCronTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { computeCronPatternFromSchedule } from 'src/modules/workflow/workflow-trigger/utils/compute-cron-pattern-from-schedule';

const getCronPatternProblem = (
  trigger: WorkflowCronTrigger,
):
  | Pick<WorkflowValidationIssue, 'code' | 'message' | 'userFriendlyMessage'>
  | undefined => {
  try {
    return isNonEmptyString(computeCronPatternFromSchedule(trigger))
      ? undefined
      : {
          code: 'MISSING_SETTING',
          message: 'No pattern provided in CUSTOM cron trigger',
          userFriendlyMessage: msg`No pattern provided in CUSTOM cron trigger`,
        };
  } catch (error) {
    if (!(error instanceof WorkflowTriggerException)) {
      throw error;
    }

    return {
      code: 'INVALID_SETTING_VALUE',
      message: error.message,
      userFriendlyMessage: error.userFriendlyMessage,
    };
  }
};

export const getCronTriggerScheduleIssues = ({
  trigger,
}: {
  trigger: WorkflowCronTrigger;
}): WorkflowValidationIssue[] => {
  const problem = getCronPatternProblem(trigger);

  return isDefined(problem)
    ? [
        {
          severity: 'error',
          ...problem,
          stepId: TRIGGER_STEP_ID,
          path:
            trigger.settings.type === 'CUSTOM'
              ? 'settings.pattern'
              : 'settings.schedule',
        },
      ]
    : [];
};
