import { getInboxThreadChannelStatus } from '@/ai/utils/get-inbox-thread-channel-status.util';

describe('getInboxThreadChannelStatus', () => {
  it('should be open when the channel never filed the chat', () => {
    expect(
      getInboxThreadChannelStatus({
        lastActivityAt: '2026-01-02T00:00:00.000Z',
        channelArchivedAt: null,
        channelSnoozedUntil: null,
      }),
    ).toBe('OPEN');
  });

  it('should be done when filed without a wake-up time', () => {
    expect(
      getInboxThreadChannelStatus({
        lastActivityAt: '2026-01-01T00:00:00.000Z',
        channelArchivedAt: '2026-01-02T00:00:00.000Z',
        channelSnoozedUntil: null,
      }),
    ).toBe('DONE');
  });

  it('should be snoozed when filed with a wake-up time', () => {
    expect(
      getInboxThreadChannelStatus({
        lastActivityAt: '2026-01-01T00:00:00.000Z',
        channelArchivedAt: '2026-01-02T00:00:00.000Z',
        channelSnoozedUntil: '2026-01-05T00:00:00.000Z',
      }),
    ).toBe('SNOOZED');
  });

  it('should reopen on activity after it was filed', () => {
    expect(
      getInboxThreadChannelStatus({
        lastActivityAt: '2026-01-03T00:00:00.000Z',
        channelArchivedAt: '2026-01-02T00:00:00.000Z',
        channelSnoozedUntil: '2026-01-05T00:00:00.000Z',
      }),
    ).toBe('OPEN');
  });
});
