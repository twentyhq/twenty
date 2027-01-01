import { useIcons } from 'twenty-ui/icon/provider';
import { themeCssVariables } from 'twenty-ui/theme';

import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { type Trigger } from '@/triggers/types/Trigger';

type TriggerTypeIconProps = {
  trigger: Pick<Trigger, 'settings'>;
};

export const TriggerTypeIcon = ({ trigger }: TriggerTypeIconProps) => {
  const { getIcon } = useIcons();
  const Icon = getIcon(getTriggerTypeLabelAndIcon(trigger).icon);

  const color =
    trigger.settings.__typename === 'TriggerDatabaseEventSettings'
      ? themeCssVariables.color.blue9
      : themeCssVariables.color.purple9;

  return <Icon color={color} size={16} />;
};
