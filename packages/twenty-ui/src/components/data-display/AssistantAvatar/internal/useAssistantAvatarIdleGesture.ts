import { useEffect, useState } from 'react';

import { type AssistantAvatarFace } from '../types/AssistantAvatarFace';

type IdlePose = {
  eyesClosed?: boolean;
  expression?: AssistantAvatarFace;
  turn?: number;
  pitch?: number;
};

type IdleStep = { pose: IdlePose; duration: number };

const REST: IdlePose = {};
const REACTIONS = [
  'happy',
  'happy',
  'happy',
  'happy',
  'curious',
  'playful',
  'surprised',
  'surprised',
  'wink',
  'love',
] as const;

const pickGlance = (): IdleStep => ({
  pose: {
    turn: (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 1.5),
    pitch: Math.round(Math.random() * 2 - 1) * 9,
  },
  duration: 550 + Math.random() * 300,
});

const pickIdleGesture = (face: AssistantAvatarFace): IdleStep[] => {
  const reactions = REACTIONS.filter((reaction) => reaction !== face);
  const expression = reactions[Math.floor(Math.random() * reactions.length)];
  const steps = [
    pickGlance(),
    { pose: { expression }, duration: 650 + Math.random() * 350 },
  ];
  if (Math.random() < 0.15) {
    steps.push({ pose: { expression, eyesClosed: true }, duration: 85 });
  }
  return steps;
};

export const useAssistantAvatarIdleGesture = (
  face: AssistantAvatarFace,
  enabled: boolean,
) => {
  const [pose, setPose] = useState<IdlePose>(REST);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    let timer: number;
    let steps: IdleStep[] = [];

    const advance = () => {
      const step = steps.shift();
      setPose(step?.pose ?? REST);
      if (step) {
        timer = window.setTimeout(advance, step.duration);
      } else {
        timer = window.setTimeout(
          () => {
            steps = pickIdleGesture(face);
            advance();
          },
          600 + Math.random() * 550,
        );
      }
    };

    const restart = () => {
      window.clearTimeout(timer);
      if (document.hidden) {
        setPose(REST);
      } else {
        steps = pickIdleGesture(face);
        advance();
      }
    };

    restart();
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', restart);
      setPose(REST);
    };
  }, [enabled, face]);

  return enabled ? pose : REST;
};
