import { WorkflowActionType } from 'twenty-shared/workflow';

import { getEmailStepBodyIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-email-step-body-issues.util';
import { type WorkflowSendEmailAction } from 'src/modules/workflow/workflow-executor/workflow-actions/types/workflow-action.type';

const getIssues = (body: string | undefined) =>
  getEmailStepBodyIssues({
    step: {
      id: 'step-1',
      name: 'Send email',
      type: WorkflowActionType.SEND_EMAIL,
      valid: true,
      settings: {
        input: { connectedAccountId: '', recipients: {}, body },
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    } as WorkflowSendEmailAction,
  });

describe('getEmailStepBodyIssues', () => {
  const content = [
    { type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] },
  ];

  it.each([
    JSON.stringify({ type: 'doc', content }),
    JSON.stringify({ type: 'doc', attrs: { schemaVersion: 1 }, content }),
  ])('accepts a serialized email document: %s', (body) => {
    expect(getIssues(body)).toEqual([]);
  });

  it.each([undefined, '', '  '])(
    'accepts a blank body, which runs as an empty document: %o',
    (body) => {
      expect(getIssues(body)).toEqual([]);
    },
  );

  it.each(['<p>Hi</p>', 'Hi {{trigger.name}},\n\nThanks'])(
    'rejects an HTML or plain text body: %s',
    (body) => {
      expect(getIssues(body)).toEqual([
        expect.objectContaining({
          code: 'INVALID_STEP_PARAMS',
          stepId: 'step-1',
          message: expect.stringContaining(
            'must be a serialized email document',
          ),
        }),
      ]);
    },
  );
});
