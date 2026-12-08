import { isMessageListFullSync } from 'src/modules/messaging/message-import-manager/utils/is-message-list-full-sync.util';

describe('isMessageListFullSync', () => {
  it('should be a full sync when no cursor is set', () => {
    expect(
      isMessageListFullSync({
        messageChannel: { syncCursor: '' },
        messageLists: [
          { previousSyncCursor: '' },
          { previousSyncCursor: null },
        ],
      }),
    ).toBe(true);
  });

  it('should not be a full sync when no list was fetched', () => {
    expect(
      isMessageListFullSync({
        messageChannel: { syncCursor: null },
        messageLists: [],
      }),
    ).toBe(false);
  });

  it('should not be a full sync when the channel has a cursor', () => {
    expect(
      isMessageListFullSync({
        messageChannel: { syncCursor: '12345' },
        messageLists: [{ previousSyncCursor: '' }],
      }),
    ).toBe(false);
  });

  it('should not be a full sync when a folder list has a cursor', () => {
    expect(
      isMessageListFullSync({
        messageChannel: { syncCursor: '' },
        messageLists: [
          { previousSyncCursor: '' },
          { previousSyncCursor: 'abc' },
        ],
      }),
    ).toBe(false);
  });
});
