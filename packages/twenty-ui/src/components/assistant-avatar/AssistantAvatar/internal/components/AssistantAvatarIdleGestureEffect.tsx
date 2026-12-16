import { useEffect } from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { ASSISTANT_AVATAR_IDLE_REST_POSE } from '../constants/assistantAvatarIdleRestPose.constant';
import { type AssistantAvatarIdlePose } from '../types/AssistantAvatarIdlePose';
import { type AssistantAvatarIdleStep } from '../types/AssistantAvatarIdleStep';
import { pickAssistantAvatarIdleGesture } from '../utils/pickAssistantAvatarIdleGesture';

type AssistantAvatarIdleGestureEffectProps = {
  face: AssistantAvatarFace;
  onPoseChange: (pose: AssistantAvatarIdlePose) => void;
};

export const AssistantAvatarIdleGestureEffect = ({
  face,
  onPoseChange,
}: AssistantAvatarIdleGestureEffectProps) => {
  useEffect(() => {
    let timer: number;
    let steps: AssistantAvatarIdleStep[] = [];

    const advance = () => {
      const step = steps.shift();
      onPoseChange(step?.pose ?? ASSISTANT_AVATAR_IDLE_REST_POSE);
      if (isDefined(step)) {
        timer = window.setTimeout(advance, step.duration);
      } else {
        timer = window.setTimeout(
          () => {
            steps = pickAssistantAvatarIdleGesture(face);
            advance();
          },
          600 + Math.random() * 550,
        );
      }
    };

    const restart = () => {
      window.clearTimeout(timer);
      if (document.hidden) {
        onPoseChange(ASSISTANT_AVATAR_IDLE_REST_POSE);
      } else {
        steps = pickAssistantAvatarIdleGesture(face);
        advance();
      }
    };

    restart();
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', restart);
      onPoseChange(ASSISTANT_AVATAR_IDLE_REST_POSE);
    };
  }, [face, onPoseChange]);

  return null;
};
