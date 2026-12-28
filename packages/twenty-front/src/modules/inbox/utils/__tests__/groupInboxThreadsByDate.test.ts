import { CalendarStartDay } from 'twenty-shared/constants';

import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { groupInboxThreadsByDate } from '@/inbox/utils/groupInboxThreadsByDate';

describe('groupInboxThreadsByDate', () => {
  const today = new Date('2026-04-26T12:00:00');

  const buildThread = ({
    id,
    updatedAt,
  }: {
    id: string;
    updatedAt: Date;
  }): AiChatThreadRecord => ({
    __typename: 'InboxThread',
    id,
    title: 'Test Thread',
    createdAt: '2026-01-01T00:00:00Z',
    deletedAt: null,
    updatedAt: updatedAt.toISOString(),
  });

  it('returns no groups if no threads', () => {
    expect(groupInboxThreadsByDate({ threads: [], today })).toEqual([]);
  });

  describe('calendar week', () => {
    const wednesday = new Date('2026-10-28T12:00:00Z');

    it('keeps group order and the original order within each group', () => {
      const threads = [
        buildThread({
          id: 'sunday',
          updatedAt: new Date('2026-10-25T10:00:00Z'),
        }),
        buildThread({
          id: 'yesterday',
          updatedAt: new Date('2026-10-27T10:00:00Z'),
        }),
        buildThread({
          id: 'today',
          updatedAt: new Date('2026-10-28T10:00:00Z'),
        }),
        buildThread({
          id: 'september',
          updatedAt: new Date('2026-09-12T10:00:00Z'),
        }),
        buildThread({
          id: 'monday',
          updatedAt: new Date('2026-10-26T10:00:00Z'),
        }),
      ];

      const groups = groupInboxThreadsByDate({
        threads,
        today: wednesday,
      });

      expect(
        groups.map(({ id, threads: groupedThreads }) => ({
          id,
          threadIds: groupedThreads.map(({ id: threadId }) => threadId),
        })),
      ).toEqual([
        { id: 'today', threadIds: ['today'] },
        { id: 'this-week', threadIds: ['yesterday', 'monday'] },
        { id: 'earlier', threadIds: ['sunday', 'september'] },
      ]);
    });

    it('starts the week on the calendar start day', () => {
      const groups = groupInboxThreadsByDate({
        threads: [
          buildThread({
            id: 'sunday',
            updatedAt: new Date('2026-10-25T10:00:00Z'),
          }),
          buildThread({
            id: 'saturday',
            updatedAt: new Date('2026-10-24T10:00:00Z'),
          }),
        ],
        today: wednesday,
        calendarStartDay: CalendarStartDay.SUNDAY,
      });

      expect(
        groups.map(({ id, threads: groupedThreads }) => ({
          id,
          threadIds: groupedThreads.map(({ id: threadId }) => threadId),
        })),
      ).toEqual([
        { id: 'this-week', threadIds: ['sunday'] },
        { id: 'earlier', threadIds: ['saturday'] },
      ]);
    });

    it('omits empty groups and keeps future activity in Today', () => {
      const groups = groupInboxThreadsByDate({
        threads: [
          buildThread({
            id: 'future',
            updatedAt: new Date('2026-10-29T10:00:00Z'),
          }),
          buildThread({
            id: 'earlier',
            updatedAt: new Date('2026-09-12T10:00:00Z'),
          }),
        ],
        today: wednesday,
      });

      expect(groups.map(({ id }) => id)).toEqual(['today', 'earlier']);
    });
  });

  describe('timezone handling', () => {
    it('keeps a thread last touched a few hours ago in Today across DST/midnight boundaries', () => {
      const todayLate = new Date('2026-04-26T23:30:00');
      const todayEarly = new Date('2026-04-26T00:15:00');

      const result = groupInboxThreadsByDate({
        threads: [
          buildThread({ id: 'late', updatedAt: todayLate }),
          buildThread({ id: 'early', updatedAt: todayEarly }),
        ],
        today,
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        id: 'today',
        threads: [{ id: 'late' }, { id: 'early' }],
      });
    });

    it('groups activity just before midnight with the rest of the week', () => {
      const yesterdayJustBeforeMidnight = new Date('2026-04-25T23:59:00');

      const [group] = groupInboxThreadsByDate({
        threads: [
          buildThread({ id: 'y', updatedAt: yesterdayJustBeforeMidnight }),
        ],
        today,
      });

      expect(group.id).toBe('this-week');
    });
  });
});
