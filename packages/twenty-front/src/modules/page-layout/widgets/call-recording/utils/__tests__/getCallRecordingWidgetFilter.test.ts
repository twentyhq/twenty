import { getCallRecordingWidgetFilter } from '@/page-layout/widgets/call-recording/utils/getCallRecordingWidgetFilter';

describe('getCallRecordingWidgetFilter', () => {
  it.each([
    {
      targetKind: 'calendarEvent',
      expected: { calendarEventId: { eq: 'id' } },
    },
    { targetKind: 'call', expected: { callId: { eq: 'id' } } },
    { targetKind: 'callRecording', expected: { id: { eq: 'id' } } },
  ] as const)('filters by $targetKind', ({ targetKind, expected }) => {
    expect(
      getCallRecordingWidgetFilter({ targetKind, targetRecordId: 'id' }),
    ).toEqual(expected);
  });

  it('returns undefined without a target record', () => {
    expect(
      getCallRecordingWidgetFilter({
        targetKind: 'call',
        targetRecordId: undefined,
      }),
    ).toBeUndefined();
  });
});
