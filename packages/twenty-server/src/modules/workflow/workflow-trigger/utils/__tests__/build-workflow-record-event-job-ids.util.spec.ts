import { buildWorkflowRecordEventJobIds } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-record-event-job-ids.util';

describe('buildWorkflowRecordEventJobIds', () => {
  it('should give each run of a dispatch its own id, the same on every attempt', () => {
    const runs = [
      { workflowId: 'workflow-id', recordId: 'alice-id' },
      { workflowId: 'workflow-id', recordId: 'bob-id' },
      { workflowId: 'workflow-id', recordId: 'alice-id' },
      { workflowId: 'other-workflow-id', recordId: 'alice-id' },
    ];

    const jobIds = buildWorkflowRecordEventJobIds({
      dispatchId: 'dispatch-id',
      runs,
    });

    expect(jobIds).toEqual([
      'dispatch-id.workflow-id.alice-id.0',
      'dispatch-id.workflow-id.bob-id.0',
      'dispatch-id.workflow-id.alice-id.1',
      'dispatch-id.other-workflow-id.alice-id.0',
    ]);
    expect(
      buildWorkflowRecordEventJobIds({ dispatchId: 'dispatch-id', runs }),
    ).toEqual(jobIds);
  });
});
