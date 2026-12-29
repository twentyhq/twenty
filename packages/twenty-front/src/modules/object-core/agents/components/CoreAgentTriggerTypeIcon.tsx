import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { getCoreAgentTriggerTypeLabelAndIcon } from '@/object-core/agents/utils/getCoreAgentTriggerTypeLabelAndIcon';
import { type Trigger } from '@/triggers/types/Trigger';

type CoreAgentTriggerTypeIconProps = {
  trigger: Pick<Trigger, 'settings'>;
};

export const CoreAgentTriggerTypeIcon = ({
  trigger,
}: CoreAgentTriggerTypeIconProps) => {
  const { getIcon } = useIcons();
  const Icon = getIcon(getCoreAgentTriggerTypeLabelAndIcon(trigger).icon);

  const color =
    trigger.settings.__typename === 'TriggerDatabaseEventSettings'
      ? themeCssVariables.color.blue9
      : themeCssVariables.color.purple9;

  return <Icon color={color} size={16} />;
};
