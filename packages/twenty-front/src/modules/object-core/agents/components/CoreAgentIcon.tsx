import { useEffect, useRef, useState } from 'react';
import {
  AssistantAvatar,
  type AssistantAvatarProps,
  type AssistantAvatarSize,
} from 'twenty-ui/components/data-display';
import { doNotTranslate } from 'twenty-shared/i18n';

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
  const avatarRef = useRef<HTMLSpanElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const tracksRowHover = activity === 'idle-on-row-hover';

  useEffect(() => {
    if (!tracksRowHover) {
      return;
    }
    const row = avatarRef.current?.closest<HTMLElement>(
      doNotTranslate('[data-table-row], .navigation-drawer-item'),
    );
    if (!row) {
      return;
    }

    const enter = (event: PointerEvent) =>
      setIsHovered(event.pointerType !== 'touch');
    const leave = () => setIsHovered(false);
    setIsHovered(
      window.matchMedia(doNotTranslate('(hover: hover)')).matches &&
        row.matches(':hover'),
    );
    row.addEventListener('pointerenter', enter);
    row.addEventListener('pointerleave', leave);
    return () => {
      row.removeEventListener('pointerenter', enter);
      row.removeEventListener('pointerleave', leave);
    };
  }, [tracksRowHover]);

  const { color, shape, face } = getCoreAgentAvatar({
    agentId,
    avatarColor,
    avatarShape,
    avatarFace,
  });

  return (
    <AssistantAvatar
      ref={avatarRef}
      activity={tracksRowHover ? (isHovered ? 'idle' : 'static') : activity}
      color={color}
      shape={shape}
      face={face}
      size={size}
    />
  );
};
