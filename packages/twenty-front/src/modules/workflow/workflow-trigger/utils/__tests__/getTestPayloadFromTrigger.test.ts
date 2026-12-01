import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { getTestPayloadFromTrigger } from '@/workflow/workflow-trigger/utils/getTestPayloadFromTrigger';
import { buildAppEventTriggerOutputSchema } from 'twenty-shared/workflow';

describe('getTestPayloadFromTrigger', () => {
  it('returns undefined for a manual trigger', () => {
    const trigger: WorkflowTrigger = {
      type: 'MANUAL',
      name: 'Test',
      settings: {
        outputSchema: {},
      },
    };

    expect(getTestPayloadFromTrigger(trigger)).toBeUndefined();
  });

  it('returns undefined for a cron trigger', () => {
    const trigger: WorkflowTrigger = {
      type: 'CRON',
      name: 'Test',
      settings: {
        type: 'DAYS',
        schedule: { day: 1, hour: 0, minute: 0 },
        outputSchema: {},
      },
    };

    expect(getTestPayloadFromTrigger(trigger)).toBeUndefined();
  });

  it('returns expectedBody for a POST webhook trigger', () => {
    const expectedBody = { message: 'Workflow was started', count: 42 };
    const trigger: WorkflowTrigger = {
      type: 'WEBHOOK',
      name: 'Test',
      settings: {
        httpMethod: 'POST',
        expectedBody,
        outputSchema: {},
        authentication: null,
      },
    };

    expect(getTestPayloadFromTrigger(trigger)).toEqual(expectedBody);
  });

  it('returns undefined for a GET webhook trigger', () => {
    const trigger: WorkflowTrigger = {
      type: 'WEBHOOK',
      name: 'Test',
      settings: {
        httpMethod: 'GET',
        outputSchema: {},
        authentication: null,
      },
    };

    expect(getTestPayloadFromTrigger(trigger)).toBeUndefined();
  });

  it('throws for a database event trigger', () => {
    const trigger: WorkflowTrigger = {
      type: 'DATABASE_EVENT',
      name: 'Test',
      settings: {
        eventName: 'company.created',
        outputSchema: {},
      },
    };

    expect(() => getTestPayloadFromTrigger(trigger)).toThrow(
      'Test workflow is not supported for database event triggers',
    );
  });

  it('returns a sample occurrence with the event name and its declared properties', () => {
    const trigger: WorkflowTrigger = {
      type: 'APP_EVENT',
      name: 'Message added',
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        outputSchema: buildAppEventTriggerOutputSchema({
          name: 'messageAdded',
          schema: {
            properties: {
              text: { type: 'string', label: 'Text' },
              attempts: { type: 'integer' },
            },
          },
        }),
      },
    };

    expect(getTestPayloadFromTrigger(trigger)).toEqual({
      id: 'test-occurrence',
      type: 'messageAdded',
      occurredAt: expect.any(String),
      properties: { text: 'My text', attempts: 20 },
    });
  });
});
