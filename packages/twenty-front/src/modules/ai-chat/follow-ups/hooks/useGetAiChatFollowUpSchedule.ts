import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatFollowUp } from '@/ai-chat/follow-ups/types/AiChatFollowUp';
import { getAiChatFollowUpTriggerLabel } from '@/ai-chat/follow-ups/utils/getAiChatFollowUpTriggerLabel';
import { useFormatAiChatThreadDate } from '@/ai-chat/threads/hooks/useFormatAiChatThreadDate';
import { TimeFormat } from '@/localization/constants/TimeFormat';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useGetAiChatFollowUpSchedule = () => {
  const { timeFormat } = useDateTimeFormat();
  const { localeCatalog } = useAtomStateValue(dateLocaleState);
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();
  const { formatAiChatThreadDay, formatAiChatThreadDateTime } =
    useFormatAiChatThreadDate();

  const getAiChatFollowUpSchedule = (followUp: AiChatFollowUp) => {
    const { runsOnceAt, expiresAt } = followUp;

    if (isDefined(runsOnceAt)) {
      return formatAiChatThreadDateTime(new Date(runsOnceAt));
    }

    const schedule = getAiChatFollowUpTriggerLabel({
      followUp,
      objectMetadataItems,
      use24HourTimeFormat: timeFormat === TimeFormat.HOUR_24,
      localeCatalog,
    });

    if (!isDefined(schedule) || !isDefined(expiresAt)) {
      return schedule;
    }

    const expirationDay = formatAiChatThreadDay(new Date(expiresAt));

    return t`${schedule} · Until ${expirationDay}`;
  };

  return { getAiChatFollowUpSchedule };
};
