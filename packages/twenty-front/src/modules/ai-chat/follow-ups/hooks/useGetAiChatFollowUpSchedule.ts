import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useFormatAiChatThreadDate } from '@/ai-chat/threads/hooks/useFormatAiChatThreadDate';
import { TimeFormat } from '@/localization/constants/TimeFormat';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type ChatSubscription } from '~/generated-metadata/graphql';
import { describeCronExpression } from '~/utils/cron-to-human/describeCronExpression';

export const useGetAiChatFollowUpSchedule = () => {
  const { timeFormat } = useDateTimeFormat();
  const { localeCatalog } = useAtomStateValue(dateLocaleState);
  const { t } = useLingui();
  const { formatAiChatThreadDay, formatAiChatThreadDateTime } =
    useFormatAiChatThreadDate();

  const describePattern = (cronPattern: string) => {
    try {
      return describeCronExpression(
        cronPattern,
        { use24HourTimeFormat: timeFormat === TimeFormat.HOUR_24 },
        localeCatalog,
      );
    } catch {
      return cronPattern;
    }
  };

  const getAiChatFollowUpSchedule = ({
    runsOnceAt,
    cronPattern,
    expiresAt,
  }: Pick<ChatSubscription, 'runsOnceAt' | 'cronPattern' | 'expiresAt'>) => {
    if (isDefined(runsOnceAt)) {
      return formatAiChatThreadDateTime(new Date(runsOnceAt));
    }

    if (!isDefined(cronPattern)) {
      return undefined;
    }

    const schedule = describePattern(cronPattern);

    if (!isDefined(expiresAt)) {
      return schedule;
    }

    const expirationDay = formatAiChatThreadDay(new Date(expiresAt));

    return t`${schedule} · Until ${expirationDay}`;
  };

  return { getAiChatFollowUpSchedule };
};
