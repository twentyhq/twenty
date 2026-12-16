import { getRecordListRowPinnedCommandMenuItems } from '@/object-record/record-list/utils/getRecordListRowPinnedCommandMenuItems';
import { EngineComponentKey } from '~/generated-metadata/graphql';

describe('getRecordListRowPinnedCommandMenuItems', () => {
  it('should keep the first two pinned triage commands by position', () => {
    const commandMenuItems = [
      {
        id: 'snooze',
        isPinned: true,
        engineComponentKey: EngineComponentKey.SNOOZE_AI_CHAT,
        position: 77,
      },
      {
        id: 'reopen',
        isPinned: true,
        engineComponentKey: EngineComponentKey.REOPEN_AI_CHAT,
        position: 76,
      },
      {
        id: 'unpinned-done',
        isPinned: false,
        engineComponentKey: EngineComponentKey.MARK_AI_CHAT_AS_DONE,
        position: 74,
      },
      {
        id: 'delete',
        isPinned: true,
        engineComponentKey: EngineComponentKey.DELETE_RECORDS,
        position: 1,
      },
      {
        id: 'done',
        isPinned: true,
        engineComponentKey: EngineComponentKey.MARK_AI_CHAT_AS_DONE,
        position: 75,
      },
    ];

    expect(
      getRecordListRowPinnedCommandMenuItems(commandMenuItems).map(
        (commandMenuItem) => commandMenuItem.id,
      ),
    ).toEqual(['done', 'reopen']);
  });
});
