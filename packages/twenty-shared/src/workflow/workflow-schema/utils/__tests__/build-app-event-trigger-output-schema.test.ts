import { buildAppEventTriggerOutputSchema } from '@/workflow/workflow-schema/utils/build-app-event-trigger-output-schema';

describe('buildAppEventTriggerOutputSchema', () => {
  it('should expose the occurrence fields and one leaf per property', () => {
    const outputSchema = buildAppEventTriggerOutputSchema({
      name: 'messageAdded',
      schema: {
        properties: {
          conversationId: {
            type: 'record',
            objectUniversalIdentifier: 'a0b1c2d3-e4f5-4a6b-8c7d-9e0f1a2b3c4d',
          },
          text: { type: 'string', label: 'Text' },
          attempts: { type: 'integer' },
          isInternal: { type: 'boolean' },
          metadata: {},
        },
      },
    });

    expect(outputSchema.type).toEqual({
      isLeaf: true,
      type: 'string',
      label: 'Event',
      value: 'messageAdded',
    });
    expect(Object.keys(outputSchema)).toEqual([
      'id',
      'type',
      'occurredAt',
      'properties',
    ]);
    expect(outputSchema.properties).toEqual({
      isLeaf: false,
      type: 'object',
      label: 'Properties',
      value: {
        conversationId: {
          isLeaf: true,
          type: 'string',
          label: 'conversationId',
          value: null,
        },
        text: { isLeaf: true, type: 'string', label: 'Text', value: null },
        attempts: {
          isLeaf: true,
          type: 'number',
          label: 'attempts',
          value: null,
        },
        isInternal: {
          isLeaf: true,
          type: 'boolean',
          label: 'isInternal',
          value: null,
        },
        metadata: {
          isLeaf: true,
          type: 'unknown',
          label: 'metadata',
          value: null,
        },
      },
    });
  });
});
