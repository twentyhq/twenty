import { getInboxThreadActionFromSelection } from '@/ai-chat/threads/utils/getInboxThreadActionFromSelection';

describe('getInboxThreadActionFromSelection', () => {
  it('skips an empty manual selection', () => {
    expect(
      getInboxThreadActionFromSelection({ selection: { threadIds: [] } }),
    ).toBeUndefined();
  });

  it('keeps the Select All filter even when no rows are loaded', () => {
    const selection = {
      recordIndexId: 'inbox',
      loadedThreadIds: [],
      filter: { not: { id: { in: ['excluded-thread'] } } },
    };

    expect(
      getInboxThreadActionFromSelection({
        selection,
        currentSelectedRecordIds: selection.loadedThreadIds,
      }),
    ).toEqual({
      input: { filter: selection.filter, threadIds: [], isSelectAll: true },
      recordIndexIdToReset: 'inbox',
    });
  });

  it('uses the original filter without clearing a newer selection', () => {
    const selection = {
      recordIndexId: 'inbox',
      loadedThreadIds: ['thread-1'],
      filter: { not: { id: { in: ['excluded-thread'] } } },
    };

    const action = getInboxThreadActionFromSelection({
      selection,
      currentSelectedRecordIds: ['thread-2'],
    });

    expect(action?.input).toEqual({
      filter: selection.filter,
      threadIds: ['thread-1'],
      isSelectAll: true,
    });
    expect(action?.recordIndexIdToReset).toBeUndefined();
  });
});
