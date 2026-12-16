import { describe, expect, it } from 'vitest';

import { type AlloCallCompletedEvent } from 'src/logic-functions/types/allo-call-completed-event.type';
import { buildAlloCallSyncFields } from 'src/logic-functions/utils/build-allo-call-sync-fields.util';

const INBOUND_CALL: AlloCallCompletedEvent = {
  id: 'cll_1',
  startDate: '2026-12-09T09:00:00.000Z',
  type: 'INBOUND',
  result: 'ANSWERED',
  fromNumber: '+33612345678',
  fromName: 'Marie Dupont',
  toNumber: '+33112345678',
  toName: 'Acme',
  lengthInMinutes: 5.5,
  userEmail: null,
  hasRecording: false,
  recordingDownloadUrl: null,
  summary: null,
  transcriptions: [],
};

const build = ({
  call = {},
  personName = null,
}: {
  call?: Partial<AlloCallCompletedEvent>;
  personName?: string | null;
} = {}) =>
  buildAlloCallSyncFields({
    call: { ...INBOUND_CALL, ...call },
    applicationId: 'application-1',
    personName,
  });

describe('buildAlloCallSyncFields', () => {
  it('should map an inbound answered call', () => {
    expect(build()).toEqual({
      title: 'Call with Marie Dupont',
      direction: 'INBOUND',
      status: 'ANSWERED',
      startedAt: '2026-12-09T09:00:00.000Z',
      endedAt: '2026-12-09T09:05:30.000Z',
      externalId: 'cll_1',
      applicationId: 'application-1',
    });
  });

  it('should name an outbound call after the person called', () => {
    expect(
      build({
        call: {
          type: 'OUTBOUND',
          fromName: 'Acme',
          toName: null,
          toNumber: '+447700900000',
        },
      }),
    ).toMatchObject({
      direction: 'OUTBOUND',
      title: 'Call with +447700900000',
    });
  });

  it('should name the call after the linked person over the name Allo sent', () => {
    expect(build({ personName: 'Marie Curie' }).title).toBe(
      'Call with Marie Curie',
    );
    expect(
      build({ call: { fromName: null }, personName: 'Marie Curie' }).title,
    ).toBe('Call with Marie Curie');
  });

  it.each([
    { result: 'VOICEMAIL', status: 'VOICEMAIL' },
    { result: 'TRANSFERRED_EXTERNAL', status: 'ANSWERED' },
    { result: 'RECEIVED', status: 'NO_ANSWER' },
    { result: 'CLOSED', status: 'NO_ANSWER' },
    { result: 'BLOCKED', status: 'FAILED' },
    { result: 'FAILED_EXTERNAL', status: 'FAILED' },
  ])('should map the $result result to $status', ({ result, status }) => {
    expect(build({ call: { result } }).status).toBe(status);
  });

  it('should fall back on the call length for a result Allo adds later', () => {
    expect(build({ call: { result: 'SOMETHING_NEW' } }).status).toBe(
      'ANSWERED',
    );
    expect(
      build({ call: { result: 'SOMETHING_NEW', lengthInMinutes: 0 } }).status,
    ).toBe('NO_ANSWER');
  });

  it('should leave the end time empty without a start or a length', () => {
    expect(build({ call: { lengthInMinutes: null } }).endedAt).toBeNull();
    expect(build({ call: { startDate: null } })).toMatchObject({
      startedAt: null,
      endedAt: null,
    });
  });
});
