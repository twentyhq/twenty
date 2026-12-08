import { getLongestMicrosoftBatchRetryAfter } from 'src/modules/messaging/message-import-manager/drivers/microsoft/utils/get-longest-microsoft-batch-retry-after.util';

describe('getLongestMicrosoftBatchRetryAfter', () => {
  it('should return the longest wait across all throttled responses', () => {
    expect(
      getLongestMicrosoftBatchRetryAfter([
        { headers: { 'Retry-After': '60' } },
        { headers: { 'retry-after': '3600' } },
        { headers: { 'Content-Type': 'application/json' } },
      ]),
    ).toBe('3600');
  });

  it('should ignore missing, zero and non-numeric values', () => {
    expect(
      getLongestMicrosoftBatchRetryAfter([
        {},
        { headers: { 'Retry-After': '0' } },
        { headers: { 'Retry-After': 'Wed, 21 Oct 2026 07:28:00 GMT' } },
      ]),
    ).toBeUndefined();
  });
});
