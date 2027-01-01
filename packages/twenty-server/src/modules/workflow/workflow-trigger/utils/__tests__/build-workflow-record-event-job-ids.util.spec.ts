import { buildWorkflowRecordEventJobIds } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-record-event-job-ids.util';

describe('buildWorkflowRecordEventJobIds', () => {
  it('should give each run of a dispatch its own id, the same on every attempt', () => {
    const runs = [
      { triggerUniversalIdentifier: 'trigger-id', recordId: 'alice-id' },
      { triggerUniversalIdentifier: 'trigger-id', recordId: 'bob-id' },
      { triggerUniversalIdentifier: 'trigger-id', recordId: 'alice-id' },
      { triggerUniversalIdentifier: 'other-trigger-id', recordId: 'alice-id' },
    ];

    const jobIds = buildWorkflowRecordEventJobIds({
      dispatchId: 'dispatch-id',
      runs,
    });

    expect(jobIds).toEqual([
      'dispatch-id.trigger-id.alice-id.0',
      'dispatch-id.trigger-id.bob-id.0',
      'dispatch-id.trigger-id.alice-id.1',
      'dispatch-id.other-trigger-id.alice-id.0',
    ]);
    expect(
      buildWorkflowRecordEventJobIds({ dispatchId: 'dispatch-id', runs }),
    ).toEqual(jobIds);
  });
});
