import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';

export type AssistantAvatarIdlePose = {
  isBlinking?: boolean;
  expression?: AssistantAvatarFace;
  turn?: number;
  pitch?: number;
};
