import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { createMockCodeStep } from 'src/modules/workflow/workflow-executor/utils/create-mock-workflow-steps.util';
import {
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { assertVersionCanBeActivated } from 'src/modules/workflow/workflow-trigger/utils/assert-version-can-be-activated.util';

const buildDraftWithDaysSchedule = (day: number) => {
  const trigger: WorkflowCronTrigger = {
    name: '',
    type: WorkflowTriggerType.CRON,
    settings: {
      type: 'DAYS',
      schedule: { day, hour: 0, minute: 0 },
      outputSchema: {},
    },
  };

  return {
    workflowVersion: {
      id: 'version-id',
      status: WorkflowVersionStatus.DRAFT,
      steps: [createMockCodeStep('step-id')],
      trigger,
    },
    isLastPublishedVersion: false,
  };
};

describe('assertVersionCanBeActivated', () => {
  it('should accept a valid cron schedule', () => {
    expect(() =>
      assertVersionCanBeActivated(buildDraftWithDaysSchedule(2)),
    ).not.toThrow();
  });

  it('should reject a cron schedule that does not produce a valid pattern', () => {
    expect(() =>
      assertVersionCanBeActivated(buildDraftWithDaysSchedule(1.5)),
    ).toThrow("Cron pattern '0 0 */1.5 * *' is invalid");
  });
});
