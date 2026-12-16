import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';
import { type AssistantAvatarIdleStep } from '../types/AssistantAvatarIdleStep';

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

const pickGlance = (): AssistantAvatarIdleStep => ({
  pose: {
    turn: (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 1.5),
    pitch: Math.round(Math.random() * 2 - 1) * 9,
  },
  duration: 550 + Math.random() * 300,
});

export const pickAssistantAvatarIdleGesture = (
  face: AssistantAvatarFace,
): AssistantAvatarIdleStep[] => {
  const reactions = REACTIONS.filter((reaction) => reaction !== face);
  const expression = reactions[Math.floor(Math.random() * reactions.length)];
  const steps = [
    pickGlance(),
    { pose: { expression }, duration: 650 + Math.random() * 350 },
  ];
  if (Math.random() < 0.15) {
    steps.push({ pose: { expression, isBlinking: true }, duration: 85 });
  }
  return steps;
};
