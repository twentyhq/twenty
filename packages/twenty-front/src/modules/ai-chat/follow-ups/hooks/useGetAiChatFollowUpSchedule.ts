import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { useFormatAiChatThreadDate } from '@/ai-chat/threads/hooks/useFormatAiChatThreadDate';
import { TimeFormat } from '@/localization/constants/TimeFormat';
import { useDateTimeFormat } from '@/localization/hooks/useDateTimeFormat';
import { dateLocaleState } from '@/localization/states/dateLocaleState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';
import { type ChatFollowUp } from '~/generated-metadata/graphql';
import { describeCronExpression } from '~/utils/cron-to-human/describeCronExpression';

export const useGetAiChatFollowUpSchedule = () => {
  const { timeFormat } = useDateTimeFormat();
  const { localeCatalog } = useAtomStateValue(dateLocaleState);
  const { t } = useLingui();
  const { objectMetadataItems } = useObjectMetadataItems();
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

  const describeRecordEvent = (recordEventName: string) => {
    const { objectType } = splitWorkflowTriggerEventName(recordEventName);
    const objectLabel =
      objectMetadataItems.find(
        ({ nameSingular }) => nameSingular === objectType,
      )?.labelPlural ?? objectType;

    return `${objectLabel} · ${getRecordEventLabelAndIcon(recordEventName).label}`;
  };

  const describeRepetition = ({
    cronPattern,
    recordEventName,
  }: Pick<ChatFollowUp, 'cronPattern' | 'recordEventName'>) => {
    if (isDefined(recordEventName)) {
      return describeRecordEvent(recordEventName);
    }

    return isDefined(cronPattern) ? describePattern(cronPattern) : undefined;
  };

  const getAiChatFollowUpSchedule = ({
    runsOnceAt,
    cronPattern,
    recordEventName,
    expiresAt,
  }: Pick<
    ChatFollowUp,
    'runsOnceAt' | 'cronPattern' | 'recordEventName' | 'expiresAt'
  >) => {
    if (isDefined(runsOnceAt)) {
      return formatAiChatThreadDateTime(new Date(runsOnceAt));
    }

    const schedule = describeRepetition({ cronPattern, recordEventName });

    if (!isDefined(schedule) || !isDefined(expiresAt)) {
      return schedule;
    }

    const expirationDay = formatAiChatThreadDay(new Date(expiresAt));

    return t`${schedule} · Until ${expirationDay}`;
  };

  return { getAiChatFollowUpSchedule };
};
