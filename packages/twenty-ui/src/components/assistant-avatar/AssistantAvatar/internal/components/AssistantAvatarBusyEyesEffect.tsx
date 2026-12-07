import { useLayoutEffect } from 'react';

type AssistantAvatarBusyEyesEffectProps = {
  busyEyes: HTMLSpanElement;
};

export const AssistantAvatarBusyEyesEffect = ({
  busyEyes,
}: AssistantAvatarBusyEyesEffectProps) => {
  useLayoutEffect(() => {
    for (const eye of Array.from(busyEyes.children)) {
      for (const animation of eye.getAnimations?.() ?? []) {
        animation.startTime = 0;
      }
    }
  }, [busyEyes]);

  return null;
};
