import { describe, expect, it } from 'vitest';

import { parseAlloConversationCall } from 'src/logic-functions/utils/parse-allo-conversation-call.util';

const ITEM = {
  id: 'cll-1',
  type: 'CALL',
  direction: 'INBOUND',
  allo_number: '+33112345678',
  contact_number: '+33612345678',
  contacts: [{ id: 'cnt-1', name: 'Marie Dupont' }],
  user: { id: 'usr-1', name: 'John', email: 'john@acme.com' },
  date: '2026-12-09T09:00:00.000Z',
  duration: 90,
  result: 'ANSWERED',
};

describe('parseAlloConversationCall', () => {
  it('should put the contact on the calling side of an inbound call', () => {
    expect(parseAlloConversationCall(ITEM)).toMatchObject({
      type: 'INBOUND',
      fromNumber: '+33612345678',
      fromName: 'Marie Dupont',
      toNumber: '+33112345678',
      toName: 'John',
      userEmail: 'john@acme.com',
    });
  });

  it('should put the Allo line on the calling side of an outbound call', () => {
    expect(
      parseAlloConversationCall({ ...ITEM, direction: 'OUTBOUND' }),
    ).toMatchObject({
      fromNumber: '+33112345678',
      fromName: 'John',
      toNumber: '+33612345678',
      toName: 'Marie Dupont',
    });
  });

  it('should take the talk time as the length and fall back on the whole call', () => {
    expect(
      parseAlloConversationCall({ ...ITEM, recording_duration: 60 }),
    ).toMatchObject({ lengthInMinutes: 1 });
    expect(parseAlloConversationCall(ITEM)).toMatchObject({
      lengthInMinutes: 1.5,
    });
  });

  it('should keep a call with no teammate, as when the AI receptionist took it', () => {
    expect(parseAlloConversationCall({ ...ITEM, user: null })).toMatchObject({
      toName: null,
      userEmail: null,
    });
  });

  it('should mark a call with a recording link as recorded', () => {
    expect(parseAlloConversationCall(ITEM)).toMatchObject({
      hasRecording: false,
    });
    expect(
      parseAlloConversationCall({
        ...ITEM,
        recording_url: 'https://storage.withallo.com/recordings/cll-1.mp3',
      }),
    ).toMatchObject({ hasRecording: true });
  });

  it.each([
    ['a message', { ...ITEM, type: 'SMS' }],
    ['an item without an id', { ...ITEM, id: '' }],
    ['a call without a direction', { ...ITEM, direction: null }],
    ['a call with an unknown direction', { ...ITEM, direction: 'INTERNAL' }],
  ])('should refuse %s', (_label, item) => {
    expect(parseAlloConversationCall(item)).toBeNull();
  });
});
