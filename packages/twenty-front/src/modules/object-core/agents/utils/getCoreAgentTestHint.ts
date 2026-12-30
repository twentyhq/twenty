import { t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { getCoreAgentTriggerTypeLabelAndIcon } from '@/object-core/agents/utils/getCoreAgentTriggerTypeLabelAndIcon';
import { type Trigger } from '@/triggers/types/Trigger';

type HintTrigger = Pick<Trigger, 'isActive' | 'settings'>;

export type CoreAgentTestHint = {
  placeholder: string;
  description: string;
};

export const getCoreAgentTestHint = ({
  triggers,
  getTriggerDetails,
  getObjectLabelSingular,
}: {
  triggers: HintTrigger[];
  getTriggerDetails: (trigger: HintTrigger) => string;
  getObjectLabelSingular: (objectMetadataId: string) => string | undefined;
}): CoreAgentTestHint | undefined => {
  const trigger = triggers.find(({ isActive }) => isActive);

  if (!isDefined(trigger)) {
    return undefined;
  }

  const { settings } = trigger;
  const details = getTriggerDetails(trigger);

  if (settings.__typename === 'TriggerCronSettings') {
    return {
      placeholder: t`Do your scheduled task now`,
      description: t`This agent normally runs ${details}, without a message. Ask it to do its scheduled task now.`,
    };
  }

  if (settings.__typename === 'TriggerAppEventSettings') {
    return {
      placeholder: t`Describe the event and its properties`,
      description: t`This agent normally starts when its app emits an event, with that event. Describe one to see how it handles it.`,
    };
  }

  if (
    settings.__typename !== 'TriggerDatabaseEventSettings' ||
    !isDefined(settings.objectMetadataId)
  ) {
    return undefined;
  }

  const objectLabel = getObjectLabelSingular(
    settings.objectMetadataId,
  )?.toLocaleLowerCase();

  if (!isDefined(objectLabel)) {
    return undefined;
  }

  const { label } = getCoreAgentTriggerTypeLabelAndIcon(trigger);

  return {
    placeholder: t`Describe a ${objectLabel} and what changed on it`,
    description: t`This agent normally starts on “${label}” for ${details}, with that record. Describe one to see how it handles it.`,
  };
};
