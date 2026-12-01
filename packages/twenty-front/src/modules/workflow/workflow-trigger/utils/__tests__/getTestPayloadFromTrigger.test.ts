import { type WorkflowTrigger } from '@/workflow/types/Workflow';
import { getTestPayloadFromTrigger } from '@/workflow/workflow-trigger/utils/getTestPayloadFromTrigger';
import { getEventPropertyValuesErrors } from 'twenty-shared/application';
import { type InputJsonSchema } from 'twenty-shared/logic-function';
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

    expect(
      getTestPayloadFromTrigger({ trigger, appEvents: [] }),
    ).toBeUndefined();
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

    expect(
      getTestPayloadFromTrigger({ trigger, appEvents: [] }),
    ).toBeUndefined();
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

    expect(getTestPayloadFromTrigger({ trigger, appEvents: [] })).toEqual(
      expectedBody,
    );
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

    expect(
      getTestPayloadFromTrigger({ trigger, appEvents: [] }),
    ).toBeUndefined();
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

    expect(() => getTestPayloadFromTrigger({ trigger, appEvents: [] })).toThrow(
      'Test workflow is not supported for database event triggers',
    );
  });

  it('returns a sample occurrence the event schema accepts', () => {
    const eventUniversalIdentifier = '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d';
    const schema: InputJsonSchema = {
      type: 'object',
      properties: {
        contactId: { type: 'record', objectUniversalIdentifier: 'person' },
        direction: { type: 'string', enum: ['received', 'sent'] },
      },
      required: ['contactId', 'direction'],
    };
    const trigger: WorkflowTrigger = {
      type: 'APP_EVENT',
      name: 'Message added',
      settings: {
        eventUniversalIdentifier,
        outputSchema: buildAppEventTriggerOutputSchema({
          name: 'messageAdded',
          schema,
        }),
      },
    };

    const payload = getTestPayloadFromTrigger({
      trigger,
      appEvents: [
        {
          universalIdentifier: eventUniversalIdentifier,
          name: 'messageAdded',
          schema,
        },
      ],
    });

    const expectedProperties = {
      contactId: '20202020-0000-4000-8000-000000000000',
      direction: 'received',
    };

    expect(payload).toEqual({
      id: 'test-occurrence',
      type: 'messageAdded',
      occurredAt: expect.any(String),
      properties: expectedProperties,
    });
    expect(
      getEventPropertyValuesErrors({
        eventName: 'messageAdded',
        schema,
        values: expectedProperties,
      }),
    ).toEqual([]);
  });

  it('throws when the trigger event is no longer installed', () => {
    const trigger: WorkflowTrigger = {
      type: 'APP_EVENT',
      name: 'Message added',
      settings: {
        eventUniversalIdentifier: '3c1d2a4b-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        outputSchema: {},
      },
    };

    expect(() => getTestPayloadFromTrigger({ trigger, appEvents: [] })).toThrow(
      'The app event of this trigger is no longer installed',
    );
  });
});
