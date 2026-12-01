import { type InputJsonSchema } from '@/logic-function/input-json-schema.type';

import { buildEventPropertyTestValues } from '../buildEventPropertyTestValues';
import { getEventPropertyValuesErrors } from '../getEventPropertyValuesErrors';

const SCHEMA: InputJsonSchema = {
  type: 'object',
  properties: {
    text: { type: 'string' },
    contactId: { type: 'record', objectUniversalIdentifier: 'person' },
    externalId: { type: 'string', format: 'uuid' },
    sentAt: { type: 'string', format: 'date-time' },
    direction: { type: 'string', enum: ['received', 'sent'] },
    attempts: { type: 'integer', minimum: 100, maximum: 200 },
    ratio: { type: 'number', maximum: 1 },
    isRead: { type: 'boolean' },
    priority: { type: 'integer', enum: ['high', 2, 5], maximum: 3 },
    metadata: {},
  },
  required: [
    'text',
    'contactId',
    'direction',
    'attempts',
    'priority',
    'metadata',
  ],
};

describe('buildEventPropertyTestValues', () => {
  it('should build values a real emission of the event accepts', () => {
    const values = buildEventPropertyTestValues(SCHEMA);

    expect(
      getEventPropertyValuesErrors({
        eventName: 'messageAdded',
        schema: SCHEMA,
        values,
      }),
    ).toEqual([]);
  });

  it('should keep the declared format, allowed values and bounds', () => {
    const values = buildEventPropertyTestValues(SCHEMA);

    expect(values.contactId).toBe('20202020-0000-4000-8000-000000000000');
    expect(values.externalId).toBe('20202020-0000-4000-8000-000000000000');
    expect(values.direction).toBe('received');
    expect(values.attempts).toBe(100);
    expect(values.ratio).toBe(1);
    expect(values.priority).toBe(2);
    expect(values.metadata).toBe('Sample text');
  });

  it('should return no values for an event without properties', () => {
    expect(buildEventPropertyTestValues({})).toEqual({});
  });
});
