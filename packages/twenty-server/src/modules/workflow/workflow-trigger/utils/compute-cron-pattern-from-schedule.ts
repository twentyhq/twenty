import { msg } from '@lingui/core/macro';
import { CronExpressionParser } from 'cron-parser';
import { convertScheduleToCronExpression } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import {
  WorkflowTriggerException,
  WorkflowTriggerExceptionCode,
} from 'src/modules/workflow/workflow-trigger/exceptions/workflow-trigger.exception';
import { type WorkflowCronTrigger } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

export const computeCronPatternFromSchedule = ({
  settings,
}: WorkflowCronTrigger): string => {
  const pattern = convertScheduleToCronExpression(settings);

  // A stored trigger may carry a type we do not know; only a custom one may lack its pattern
  if (settings.type !== 'CUSTOM' && !isDefined(pattern)) {
    throw new WorkflowTriggerException(
      'Unsupported cron schedule type',
      WorkflowTriggerExceptionCode.INVALID_WORKFLOW_TRIGGER,
      {
        userFriendlyMessage: msg`Unsupported cron schedule type`,
      },
    );
  }

  try {
    CronExpressionParser.parse(pattern);
  } catch (error) {
    throw new WorkflowTriggerException(
      `Cron pattern '${pattern}' is invalid: ${error.message}`,
      WorkflowTriggerExceptionCode.INVALID_WORKFLOW_TRIGGER,
      {
        userFriendlyMessage: msg`Cron pattern "${pattern}" is invalid`,
      },
    );
  }

  return pattern;
};
