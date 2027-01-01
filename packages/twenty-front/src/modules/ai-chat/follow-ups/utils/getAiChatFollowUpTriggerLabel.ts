import { type Locale } from 'date-fns';
import { isDefined } from 'twenty-shared/utils';

import { type AiChatFollowUp } from '@/ai-chat/follow-ups/types/AiChatFollowUp';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { splitWorkflowTriggerEventName } from '@/workflow/utils/splitWorkflowTriggerEventName';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';
import { describeCronExpression } from '~/utils/cron-to-human/describeCronExpression';

type GetAiChatFollowUpTriggerLabelArgs = {
  followUp: Pick<
    AiChatFollowUp,
    | 'cronPattern'
    | 'recordEventName'
    | 'appEventLabel'
    | 'appEventApplicationName'
  >;
  objectMetadataItems: Pick<
    EnrichedObjectMetadataItem,
    'nameSingular' | 'labelPlural'
  >[];
  use24HourTimeFormat: boolean;
  localeCatalog?: Locale;
};

export const getAiChatFollowUpTriggerLabel = ({
  followUp: {
    cronPattern,
    recordEventName,
    appEventLabel,
    appEventApplicationName,
  },
  objectMetadataItems,
  use24HourTimeFormat,
  localeCatalog,
}: GetAiChatFollowUpTriggerLabelArgs): string | undefined => {
  if (isDefined(recordEventName)) {
    const { objectType } = splitWorkflowTriggerEventName(recordEventName);
    const objectLabel =
      objectMetadataItems.find(
        ({ nameSingular }) => nameSingular === objectType,
      )?.labelPlural ?? objectType;

    return `${objectLabel} · ${getRecordEventLabelAndIcon(recordEventName).label}`;
  }

  if (isDefined(appEventLabel)) {
    return [appEventApplicationName, appEventLabel]
      .filter(isDefined)
      .join(' · ');
  }

  if (!isDefined(cronPattern)) {
    return undefined;
  }

  try {
    return describeCronExpression(
      cronPattern,
      { use24HourTimeFormat },
      localeCatalog,
    );
  } catch {
    return cronPattern;
  }
};
