import { FieldActorSource } from 'twenty-shared/types';

import { buildWorkflowRunSource } from 'src/modules/workflow/workflow-trigger/utils/build-workflow-run-source.util';

const WORKFLOW_ID = '20202020-9c4b-4d3e-8f1a-3b2c1d0e9f8a';

describe('buildWorkflowRunSource', () => {
  it('should name the run after the workflow', () => {
    expect(
      buildWorkflowRunSource({ id: WORKFLOW_ID, name: 'Send invoice' }),
    ).toEqual({
      source: FieldActorSource.WORKFLOW,
      name: 'Send invoice',
      context: { workflowId: WORKFLOW_ID },
      workspaceMemberId: null,
    });
  });

  it('should trim the name it uses', () => {
    expect(
      buildWorkflowRunSource({ id: WORKFLOW_ID, name: '  Send invoice  ' })
        .name,
    ).toBe('Send invoice');
  });

  it('should fall back to the default name when there is none', () => {
    for (const workflowName of [null, '', '   ']) {
      expect(
        buildWorkflowRunSource({ id: WORKFLOW_ID, name: workflowName }).name,
      ).toBe('Workflow');
    }
  });
});
