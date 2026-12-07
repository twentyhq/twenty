import {
  AssistantAvatar,
  type AssistantAvatarProps,
  type AssistantAvatarSize,
} from 'twenty-ui/components/assistant-avatar';

import { useIsCoreAgentRowHovered } from '@/object-core/agents/hooks/useIsCoreAgentRowHovered';
import { getCoreAgentAvatar } from '@/object-core/agents/utils/getCoreAgentAvatar';

type CoreAgentIconProps = {
  agentId?: string;
  avatarColor?: string | null;
  avatarShape?: string | null;
  avatarFace?: string | null;
  size: AssistantAvatarSize;
  activity?: AssistantAvatarProps['activity'] | 'idle-on-row-hover';
};

export const CoreAgentIcon = ({
  agentId,
  avatarColor,
  avatarShape,
  avatarFace,
  activity,
  size,
}: CoreAgentIconProps) => {
  const isIdleOnRowHover = activity === 'idle-on-row-hover';
  const { avatarRef, isRowHovered } =
    useIsCoreAgentRowHovered(isIdleOnRowHover);
  const rowHoverActivity = isRowHovered ? 'idle' : 'static';

  const { color, shape, face } = getCoreAgentAvatar({
    agentId,
    avatarColor,
    avatarShape,
    avatarFace,
  });

  return (
    <AssistantAvatar
      ref={avatarRef}
      activity={isIdleOnRowHover ? rowHoverActivity : activity}
      color={color}
      shape={shape}
      face={face}
      size={size}
    />
  );
};
