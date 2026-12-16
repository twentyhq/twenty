import { type AssistantAvatarShape } from '../../types/AssistantAvatarShape';

export const ASSISTANT_AVATAR_EYE_DEPTH_BY_SHAPE = {
  arch: 29,
  burst: 25,
  circle: 40,
  cloud: 30,
  clover: 31,
  cookie: 29,
  flower: 30,
  gem: 31,
  hexagon: 28,
  pill: 27,
} satisfies Record<AssistantAvatarShape, number>;
