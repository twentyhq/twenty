import {
  type ObjectRecordCreateEvent,
  type ObjectRecordDestroyEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';

import { maskEventFields } from 'src/engine/permissions/record-read-custom-permissions/utils/mask-event-fields.util';

const MASKED_VALUE_BY_FIELD_NAME = {
  subject: 'masked',
  text: 'masked',
  searchVector: null,
};

const message = {
  id: 'message-1',
  subject: 'Offer',
  text: 'Confidential',
  searchVector: "'offer':1",
  isDraft: false,
};

const maskedMessage = {
  id: 'message-1',
  subject: 'masked',
  text: 'masked',
  searchVector: null,
  isDraft: false,
};

describe('maskEventFields', () => {
  it('should mask the record of a created event', () => {
    const event: ObjectRecordCreateEvent = {
      eventId: 'event-1',
      recordId: 'message-1',
      properties: { after: message },
    };

    expect(
      maskEventFields({
        event,
        maskedValueByFieldName: MASKED_VALUE_BY_FIELD_NAME,
      }),
    ).toEqual({ ...event, properties: { after: maskedMessage } });
  });

  it('should mask both sides of an update and keep which fields changed', () => {
    const event: ObjectRecordUpdateEvent = {
      eventId: 'event-1',
      recordId: 'message-1',
      properties: {
        updatedFields: ['subject', 'isDraft'],
        before: { ...message, subject: 'Draft offer', isDraft: true },
        after: message,
        diff: {
          subject: { before: 'Draft offer', after: 'Offer' },
          isDraft: { before: true, after: false },
        },
      },
    };

    expect(
      maskEventFields({
        event,
        maskedValueByFieldName: MASKED_VALUE_BY_FIELD_NAME,
      }).properties,
    ).toEqual({
      updatedFields: ['subject', 'isDraft'],
      before: { ...maskedMessage, isDraft: true },
      after: maskedMessage,
      diff: {
        subject: { before: 'masked', after: 'masked' },
        isDraft: { before: true, after: false },
      },
    });
  });

  it('should mask the last snapshot of a destroyed event', () => {
    const event: ObjectRecordDestroyEvent = {
      eventId: 'event-1',
      recordId: 'message-1',
      properties: { before: message },
    };

    expect(
      maskEventFields({
        event,
        maskedValueByFieldName: MASKED_VALUE_BY_FIELD_NAME,
      }).properties,
    ).toEqual({ before: maskedMessage });
  });

  it('should not add masked fields the event does not carry', () => {
    const event: ObjectRecordCreateEvent = {
      eventId: 'event-1',
      recordId: 'message-1',
      properties: { after: { id: 'message-1', isDraft: false } },
    };

    expect(
      maskEventFields({
        event,
        maskedValueByFieldName: MASKED_VALUE_BY_FIELD_NAME,
      }).properties,
    ).toEqual({ after: { id: 'message-1', isDraft: false } });
  });

  it('should leave the original event untouched for the other readers of the batch', () => {
    const event: ObjectRecordUpdateEvent = {
      eventId: 'event-1',
      recordId: 'message-1',
      properties: {
        updatedFields: ['subject'],
        before: { ...message, subject: 'Draft offer' },
        after: message,
        diff: { subject: { before: 'Draft offer', after: 'Offer' } },
      },
    };
    const originalEvent = structuredClone(event);

    maskEventFields({
      event,
      maskedValueByFieldName: MASKED_VALUE_BY_FIELD_NAME,
    });

    expect(event).toEqual(originalEvent);
  });
});
