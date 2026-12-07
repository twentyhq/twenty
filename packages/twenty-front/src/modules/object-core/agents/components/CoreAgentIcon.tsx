import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  AssistantAvatar,
  type AssistantAvatarProps,
  type AssistantAvatarSize,
} from 'twenty-ui/components/assistant-avatar';

import { CoreAgentRowHoverEffect } from '@/object-core/agents/components/CoreAgentRowHoverEffect';
import { getCoreAgentAvatar } from '@/object-core/agents/utils/getCoreAgentAvatar';

type CoreAgentIconProps = {
  agentId?: string;
  avatarColor?: string | null;
  avatarShape?: string | null;
  avatarFace?: string | null;
  size: AssistantAvatarSize;
  activity?: AssistantAvatarProps['activity'];
  isIdleOnRowHover?: boolean;
};

export const CoreAgentIcon = ({
  agentId,
  avatarColor,
  avatarShape,
  avatarFace,
  activity,
  isIdleOnRowHover = false,
  size,
}: CoreAgentIconProps) => {
  const [avatar, setAvatar] = useState<HTMLSpanElement | null>(null);
  const [isRowHovered, setIsRowHovered] = useState(false);
  const rowHoverActivity = isRowHovered ? 'idle' : 'static';

  const { color, shape, face } = getCoreAgentAvatar({
    agentId,
    avatarColor,
    avatarShape,
    avatarFace,
  });

  return (
    <>
      <AssistantAvatar
        ref={isIdleOnRowHover ? setAvatar : undefined}
        activity={isIdleOnRowHover ? rowHoverActivity : activity}
        color={color}
        shape={shape}
        face={face}
        size={size}
      />
      {isIdleOnRowHover && isDefined(avatar) && (
        <CoreAgentRowHoverEffect
          avatar={avatar}
          onRowHoverChange={setIsRowHovered}
        />
      )}
    </>
  );
};
