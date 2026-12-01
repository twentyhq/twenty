import { useEffect, useRef, useState } from 'react';

import { type AssistantAvatarFace } from '../types/AssistantAvatarFace';

type IdlePose = {
  eyesClosed?: boolean;
  expression?: AssistantAvatarFace;
  turn?: number;
  pitch?: number;
};

type IdleStep = { pose: IdlePose; duration: number };

const REST: IdlePose = {};
const BLINK: IdleStep = { pose: { eyesClosed: true }, duration: 85 };
const ENTRY_GLANCE: IdleStep = { pose: { turn: 3, pitch: 9 }, duration: 800 };
const REACTIONS = [
  'happy',
  'happy',
  'happy',
  'happy',
  'sleepy',
  'sleepy',
  'sleepy',
  'surprised',
  'surprised',
  'wink',
  'love',
] as const;

const pickIdleGesture = (face: AssistantAvatarFace): IdleStep[] => {
  const choice = Math.random();
  if (choice < 0.52) return [BLINK];

  if (choice < 0.82) {
    return [
      {
        pose: {
          turn: (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random()),
          pitch: Math.round(Math.random() * 2 - 1) * 9,
        },
        duration: 700 + Math.random() * 500,
      },
    ];
  }

  const expression = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
  if (expression === face) return [BLINK];

  return [
    BLINK,
    { pose: { expression }, duration: 850 + Math.random() * 650 },
    { pose: { expression, eyesClosed: true }, duration: BLINK.duration },
  ];
};

export const useAssistantAvatarIdleGesture = (
  face: AssistantAvatarFace,
  enabled: boolean,
) => {
  const [pose, setPose] = useState<IdlePose>(REST);
  const wasIdle = useRef(enabled);

  useEffect(() => {
    const enteringIdle = !wasIdle.current && enabled;
    wasIdle.current = enabled;
    if (!enabled) return;
    let timer: number;
    let steps: IdleStep[] =
      enteringIdle && !document.hidden ? [BLINK, ENTRY_GLANCE] : [];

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
          2800 + Math.random() * 4000,
        );
      }
    };

    const restart = () => {
      window.clearTimeout(timer);
      steps = [];
      if (document.hidden) {
        setPose(REST);
      } else {
        advance();
      }
    };

    if (!document.hidden) advance();
    document.addEventListener('visibilitychange', restart);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', restart);
      setPose(REST);
    };
  }, [enabled, face]);

  return enabled ? pose : REST;
};
