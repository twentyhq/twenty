import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import {
  CoreAgentIcon,
  type CoreAgentIconProps,
} from '@/object-core/agents/components/CoreAgentIcon';
import { CoreAgentRowHoverEffect } from '@/object-core/agents/components/CoreAgentRowHoverEffect';

type CoreAgentRowIconProps = Omit<CoreAgentIconProps, 'activity' | 'ref'>;

export const CoreAgentRowIcon = ({
  agentId,
  avatarColor,
  avatarShape,
  avatarFace,
  size,
}: CoreAgentRowIconProps) => {
  const [avatar, setAvatar] = useState<HTMLSpanElement | null>(null);
  const [isRowHovered, setIsRowHovered] = useState(false);

  return (
    <>
      <CoreAgentIcon
        ref={setAvatar}
        activity={isRowHovered ? 'idle' : 'static'}
        agentId={agentId}
        avatarColor={avatarColor}
        avatarShape={avatarShape}
        avatarFace={avatarFace}
        size={size}
      />
      {isDefined(avatar) && (
        <CoreAgentRowHoverEffect
          avatar={avatar}
          onRowHoverChange={setIsRowHovered}
        />
      )}
    </>
  );
};
