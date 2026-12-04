import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';

export type AssistantAvatarIdlePose = {
  eyesClosed?: boolean;
  expression?: AssistantAvatarFace;
  turn?: number;
  pitch?: number;
};
