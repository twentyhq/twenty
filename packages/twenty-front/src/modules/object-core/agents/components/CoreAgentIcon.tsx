import { type Ref } from 'react';
import {
  AssistantAvatar,
  type AssistantAvatarActivity,
  type AssistantAvatarSize,
} from 'twenty-ui/components/assistant-avatar';

import { getCoreAgentAvatar } from '@/object-core/agents/utils/getCoreAgentAvatar';

export type CoreAgentIconProps = {
  agentId?: string;
  avatarColor?: string | null;
  avatarShape?: string | null;
  avatarFace?: string | null;
  size: AssistantAvatarSize;
  activity?: AssistantAvatarActivity;
  ref?: Ref<HTMLSpanElement>;
};

export const CoreAgentIcon = ({
  agentId,
  avatarColor,
  avatarShape,
  avatarFace,
  activity,
  size,
  ref,
}: CoreAgentIconProps) => {
  const { color, shape, face } = getCoreAgentAvatar({
    agentId,
    avatarColor,
    avatarShape,
    avatarFace,
  });

  return (
    <AssistantAvatar
      ref={ref}
      activity={activity}
      color={color}
      shape={shape}
      face={face}
      size={size}
    />
  );
};
