import { getCronTriggerScheduleIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-cron-trigger-schedule-issues.util';
import {
  type WorkflowCronTrigger,
  WorkflowTriggerType,
} from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const getIssues = (settings: WorkflowCronTrigger['settings']) =>
  getCronTriggerScheduleIssues({
    trigger: { name: 'Schedule', type: WorkflowTriggerType.CRON, settings },
  });

describe('getCronTriggerScheduleIssues', () => {
  it.each(['0 9 * * 1', '*/15 * * * *'])(
    'accepts the custom pattern "%s"',
    (pattern) => {
      expect(getIssues({ type: 'CUSTOM', pattern, outputSchema: {} })).toEqual(
        [],
      );
    },
  );

  it('accepts a schedule', () => {
    expect(
      getIssues({
        type: 'DAYS',
        schedule: { day: 1, hour: 9, minute: 0 },
        outputSchema: {},
      }),
    ).toEqual([]);
  });

  it.each([
    ['', 'MISSING_SETTING'],
    ['every monday', 'INVALID_SETTING_VALUE'],
  ])('reports the custom pattern "%s" as %s', (pattern, code) => {
    expect(getIssues({ type: 'CUSTOM', pattern, outputSchema: {} })).toEqual([
      expect.objectContaining({
        code,
        stepId: 'trigger',
        path: 'settings.pattern',
      }),
    ]);
  });
});
