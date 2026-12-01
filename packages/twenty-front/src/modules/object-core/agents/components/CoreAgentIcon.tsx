import {
  AssistantAvatar,
  type AssistantAvatarProps,
  type AssistantAvatarSize,
} from 'twenty-ui/components/data-display';

import { getCoreAgentAvatar } from '@/object-core/agents/utils/getCoreAgentAvatar';

type CoreAgentIconProps = {
  agentId?: string;
  avatarColor?: string | null;
  avatarShape?: string | null;
  size: AssistantAvatarSize;
  activity?: AssistantAvatarProps['activity'];
};

export const CoreAgentIcon = ({
  agentId,
  avatarColor,
  avatarShape,
  activity,
  size,
}: CoreAgentIconProps) => {
  const { color, shape } = getCoreAgentAvatar({
    agentId,
    avatarColor,
    avatarShape,
  });

  return (
    <AssistantAvatar
      activity={activity}
      color={color}
      shape={shape}
      size={size}
    />
  );
};
