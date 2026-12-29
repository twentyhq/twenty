import { HTTPMethod } from 'twenty-shared/types';

import { buildRecordEventTriggerSamplePayload } from '@/triggers/utils/buildRecordEventTriggerSamplePayload';
import { buildRouteTriggerSamplePayload } from '@/triggers/utils/buildRouteTriggerSamplePayload';

describe('buildRouteTriggerSamplePayload', () => {
  it('omits the body for GET requests only', () => {
    expect(
      buildRouteTriggerSamplePayload({
        path: '/hello',
        httpMethods: [HTTPMethod.GET],
      }),
    ).toMatchObject({
      body: null,
      requestContext: { http: { method: HTTPMethod.GET, path: '/s/hello' } },
    });
    expect(
      buildRouteTriggerSamplePayload({
        path: '/hello',
        httpMethods: [HTTPMethod.POST],
      }),
    ).toMatchObject({ body: {} });
  });
});

describe('buildRecordEventTriggerSamplePayload', () => {
  it('has no previous state for a created record', () => {
    expect(
      buildRecordEventTriggerSamplePayload({
        recordEvent: { object: 'person', action: 'created', updatedFields: [] },
        isBatched: false,
      }),
    ).toEqual({
      name: 'person.created',
      objectMetadata: { nameSingular: 'person' },
      properties: { after: {}, before: null, updatedFields: [] },
    });
  });

  it('lists one entry per record when records are grouped', () => {
    expect(
      buildRecordEventTriggerSamplePayload({
        recordEvent: {
          object: 'person',
          action: 'updated',
          updatedFields: ['name'],
        },
        isBatched: true,
      }),
    ).toEqual({
      name: 'person.updated',
      objectMetadata: { nameSingular: 'person' },
      events: [
        { properties: { after: {}, before: {}, updatedFields: ['name'] } },
      ],
    });
  });
});
