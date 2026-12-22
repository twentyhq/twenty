import { WorkflowActionType } from 'twenty-shared/workflow';

import { getWaitForEventNameIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-wait-for-event-name-issues.util';

const getIssues = (eventName: string) =>
  getWaitForEventNameIssues({
    step: {
      id: 'step-1',
      name: 'Wait for reply',
      type: WorkflowActionType.WAIT_FOR_EVENT,
      valid: true,
      settings: {
        input: { eventName },
        outputSchema: {},
        errorHandlingOptions: {
          retryOnFailure: { value: 0 },
          continueOnFailure: { value: false },
        },
      },
    },
    objectIdByNameSingular: { company: 'company-id', person: 'person-id' },
  });

describe('getWaitForEventNameIssues', () => {
  it('accepts an event of an object of the workspace', () => {
    expect(getIssues('company.updated')).toEqual([]);
  });

  it('flags a value that is not an event name', () => {
    expect(getIssues('company.renamed')).toEqual([
      expect.objectContaining({
        code: 'INVALID_SETTING_VALUE',
        message: 'Step "Wait for reply" has no valid event to wait for.',
      }),
    ]);
  });

  it('flags an event of an unknown object and suggests a full event name', () => {
    expect(getIssues('compny.updated')).toEqual([
      expect.objectContaining({
        code: 'INVALID_SETTING_VALUE',
        stepId: 'step-1',
        path: 'settings.input.eventName',
        suggestions: ['company.updated'],
      }),
    ]);
  });
});
