import { t } from '@lingui/core/macro';
import { differenceInCalendarDays, startOfWeek } from 'date-fns';
import { CalendarStartDay } from 'twenty-shared/constants';
import { isNonEmptyArray } from 'twenty-shared/utils';

import { type AiChatThreadDateGroup } from '@/inbox/types/AiChatThreadDateGroup';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatThreadLastActivityAt } from '@/ai-chat/threads/utils/getAiChatThreadLastActivityAt';

const getDaysSinceWeekStart = ({
  today,
  calendarStartDay,
}: {
  today: Date;
  calendarStartDay: CalendarStartDay;
}) =>
  differenceInCalendarDays(
    today,
    startOfWeek(today, {
      weekStartsOn:
        calendarStartDay === CalendarStartDay.SYSTEM
          ? CalendarStartDay.MONDAY
          : calendarStartDay,
    }),
  );

export const groupInboxThreadsByDate = ({
  threads,
  today = new Date(),
  calendarStartDay = CalendarStartDay.MONDAY,
}: {
  threads: AiChatThreadRecord[];
  today?: Date;
  calendarStartDay?: CalendarStartDay;
}): AiChatThreadDateGroup[] => {
  const daysSinceWeekStart = getDaysSinceWeekStart({ today, calendarStartDay });
  const todayThreads: AiChatThreadRecord[] = [];
  const thisWeekThreads: AiChatThreadRecord[] = [];
  const earlierThreads: AiChatThreadRecord[] = [];

  for (const thread of threads) {
    const daysSinceActivity = differenceInCalendarDays(
      today,
      new Date(getAiChatThreadLastActivityAt(thread)),
    );

    if (daysSinceActivity <= 0) {
      todayThreads.push(thread);

      continue;
    }

    if (daysSinceActivity <= daysSinceWeekStart) {
      thisWeekThreads.push(thread);

      continue;
    }

    earlierThreads.push(thread);
  }

  return [
    { id: 'today', title: t`Today`, threads: todayThreads },
    { id: 'this-week', title: t`This week`, threads: thisWeekThreads },
    { id: 'earlier', title: t`Earlier`, threads: earlierThreads },
  ].filter((group) => isNonEmptyArray(group.threads));
};
