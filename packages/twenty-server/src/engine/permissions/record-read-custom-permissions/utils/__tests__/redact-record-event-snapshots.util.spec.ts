import {
  type ObjectRecordCreateEvent,
  type ObjectRecordUpdateEvent,
} from 'twenty-shared/database-events';
import { type ObjectRecord } from 'twenty-shared/types';

import { redactRecordEventSnapshots } from 'src/engine/permissions/record-read-custom-permissions/utils/redact-record-event-snapshots.util';

const RECORD_ID = 'record-1';

type MessageSnapshot = { id?: string; subject: string; receivedAt?: string };

const maskSubject = async (records: ObjectRecord[]) => {
  for (const record of records) {
    if ('subject' in record) {
      record.subject = 'MASKED';
    }
  }
};

const buildUpdateEvent = (): ObjectRecordUpdateEvent<MessageSnapshot> => ({
  eventId: 'event-1',
  recordId: RECORD_ID,
  properties: {
    before: { id: RECORD_ID, subject: 'Before', receivedAt: 'today' },
    after: { id: RECORD_ID, subject: 'After', receivedAt: 'today' },
    diff: { subject: { before: 'Before', after: 'After' } },
    updatedFields: ['subject'],
  },
});

describe('redactRecordEventSnapshots', () => {
  it('redacts the before and after snapshots and both sides of the diff', async () => {
    const [redactedEvent] = await redactRecordEventSnapshots({
      events: [buildUpdateEvent()],
      redactRecords: maskSubject,
    });

    expect(redactedEvent.properties).toEqual({
      before: { id: RECORD_ID, subject: 'MASKED', receivedAt: 'today' },
      after: { id: RECORD_ID, subject: 'MASKED', receivedAt: 'today' },
      diff: { subject: { before: 'MASKED', after: 'MASKED' } },
      updatedFields: ['subject'],
    });
  });

  it('leaves the given events untouched', async () => {
    const event = buildUpdateEvent();

    await redactRecordEventSnapshots({
      events: [event],
      redactRecords: maskSubject,
    });

    expect(event).toEqual(buildUpdateEvent());
  });

  it('passes the record id with a snapshot without one and keeps the snapshot without it', async () => {
    const seenIds: string[] = [];
    const createEvent: ObjectRecordCreateEvent<MessageSnapshot> = {
      eventId: 'event-2',
      recordId: RECORD_ID,
      properties: { after: { subject: 'After' } },
    };

    const [redactedEvent] = await redactRecordEventSnapshots({
      events: [createEvent],
      redactRecords: async (records) => {
        seenIds.push(...records.map((record) => record.id));
        await maskSubject(records);
      },
    });

    expect(seenIds).toEqual([RECORD_ID]);
    expect(redactedEvent.properties).toEqual({ after: { subject: 'MASKED' } });
  });
});
