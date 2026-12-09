import { WorkflowVersionStatus } from 'src/engine/core-modules/workflow/entities/workflow-version.entity';
import { type WorkflowAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';
import {
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';
import { assertVersionCanBeActivated } from 'src/modules/workflow/workflow-trigger/utils/assert-version-can-be-activated.util';

const buildDraftWithDaysSchedule = (day: number) => ({
  workflowVersion: {
    id: 'version-id',
    status: WorkflowVersionStatus.DRAFT,
    steps: [{ id: 'step-id', type: 'CODE' } as WorkflowAction],
    trigger: {
      name: '',
      type: WorkflowTriggerType.CRON,
      settings: {
        type: 'DAYS',
        schedule: { day, hour: 0, minute: 0 },
        outputSchema: {},
      },
    } as WorkflowCronTrigger,
  },
  isLastPublishedVersion: false,
});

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
