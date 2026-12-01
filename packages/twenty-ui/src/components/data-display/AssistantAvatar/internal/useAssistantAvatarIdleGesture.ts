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
  const choice = Math.random();
  if (choice < 0.68) return [pickGlance()];
  if (choice < 0.82) return [BLINK];

  const expression = REACTIONS[Math.floor(Math.random() * REACTIONS.length)];
  if (expression === face) return [pickGlance()];

  return [
    BLINK,
    { pose: { expression }, duration: 650 + Math.random() * 350 },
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
      enteringIdle && !document.hidden ? [pickGlance()] : [];
    let lastGestureWasGlance = false;

    const advance = () => {
      const step = steps.shift();
      setPose(step?.pose ?? REST);
      if (step) {
        lastGestureWasGlance = step.pose.turn !== undefined;
        timer = window.setTimeout(advance, step.duration);
      } else {
        timer = window.setTimeout(
          () => {
            steps = lastGestureWasGlance
              ? pickIdleGesture(face)
              : [pickGlance()];
            advance();
          },
          600 + Math.random() * 550,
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
