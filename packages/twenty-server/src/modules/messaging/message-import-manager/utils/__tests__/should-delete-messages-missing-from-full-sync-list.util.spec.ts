import { MessageFolderImportPolicy } from 'twenty-shared/types';

import { shouldDeleteMessagesMissingFromFullSyncList } from 'src/modules/messaging/message-import-manager/utils/should-delete-messages-missing-from-full-sync-list.util';

describe('shouldDeleteMessagesMissingFromFullSyncList', () => {
  it('should delete on a full sync of an ALL_FOLDERS channel', () => {
    expect(
      shouldDeleteMessagesMissingFromFullSyncList({
        messageChannel: {
          syncCursor: '',
          messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
        },
        messageLists: [{ previousSyncCursor: '' }],
      }),
    ).toBe(true);
  });

  it('should not delete on a full sync of a SELECTED_FOLDERS channel, whose list misses archived messages', () => {
    expect(
      shouldDeleteMessagesMissingFromFullSyncList({
        messageChannel: {
          syncCursor: '',
          messageFolderImportPolicy: MessageFolderImportPolicy.SELECTED_FOLDERS,
        },
        messageLists: [{ previousSyncCursor: '' }],
      }),
    ).toBe(false);
  });

  it('should not delete when no folder was listed', () => {
    expect(
      shouldDeleteMessagesMissingFromFullSyncList({
        messageChannel: {
          syncCursor: null,
          messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
        },
        messageLists: [],
      }),
    ).toBe(false);
  });

  it('should not delete on an incremental sync', () => {
    expect(
      shouldDeleteMessagesMissingFromFullSyncList({
        messageChannel: {
          syncCursor: '12345',
          messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
        },
        messageLists: [{ previousSyncCursor: '' }],
      }),
    ).toBe(false);
  });

  it('should not delete when a folder list is incremental', () => {
    expect(
      shouldDeleteMessagesMissingFromFullSyncList({
        messageChannel: {
          syncCursor: '',
          messageFolderImportPolicy: MessageFolderImportPolicy.ALL_FOLDERS,
        },
        messageLists: [
          { previousSyncCursor: '' },
          { previousSyncCursor: 'abc' },
        ],
      }),
    ).toBe(false);
  });
});
