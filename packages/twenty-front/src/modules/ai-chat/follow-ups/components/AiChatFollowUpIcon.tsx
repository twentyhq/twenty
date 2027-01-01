import { isDefined } from 'twenty-shared/utils';
import { IconClock, IconRepeat } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

import { APP_EVENT_TRIGGER } from '@/workflow/workflow-trigger/constants/triggers/AppEventTrigger';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';
import { type ChatFollowUp } from '~/generated-metadata/graphql';

type AiChatFollowUpIconProps = {
  followUp: Pick<
    ChatFollowUp,
    'cronPattern' | 'recordEventName' | 'appEventLabel'
  >;
};

export const AiChatFollowUpIcon = ({
  followUp: { cronPattern, recordEventName, appEventLabel },
}: AiChatFollowUpIconProps) => {
  const { getIcon } = useIcons();

  if (isDefined(recordEventName)) {
    const Icon = getIcon(getRecordEventLabelAndIcon(recordEventName).icon);

    return <Icon size={16} />;
  }

  if (isDefined(appEventLabel)) {
    const Icon = getIcon(APP_EVENT_TRIGGER.icon);

    return <Icon size={16} />;
  }

  return isDefined(cronPattern) ? (
    <IconRepeat size={16} />
  ) : (
    <IconClock size={16} />
  );
};
