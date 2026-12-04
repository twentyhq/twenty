import { useLayoutEffect } from 'react';

type AssistantAvatarHeadDelayEffectProps = {
  avatar: HTMLSpanElement;
};

// Mounted only for avatars that start busy, so a replacement avatar keeps the
// head turn in phase with the one it replaces.
export const AssistantAvatarHeadDelayEffect = ({
  avatar,
}: AssistantAvatarHeadDelayEffectProps) => {
  useLayoutEffect(() => {
    const time = avatar.ownerDocument.timeline?.currentTime;
    if (typeof time === 'number') {
      avatar.style.setProperty('--assistant-avatar-head-delay', `${-time}ms`);
    }
  }, [avatar]);

  return null;
};
