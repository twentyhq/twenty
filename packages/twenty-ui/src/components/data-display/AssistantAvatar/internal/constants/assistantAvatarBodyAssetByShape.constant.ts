import arch from '../assets/body-arch.webp?url';
import burst from '../assets/body-burst.webp?url';
import circle from '../assets/body-circle.webp?url';
import cloud from '../assets/body-cloud.webp?url';
import clover from '../assets/body-clover.webp?url';
import cookie from '../assets/body-cookie.webp?url';
import flower from '../assets/body-flower.webp?url';
import gem from '../assets/body-gem.webp?url';
import hexagon from '../assets/body-hexagon.webp?url';
import pill from '../assets/body-pill.webp?url';
import { type AssistantAvatarShape } from '../../types/AssistantAvatarShape';

export const ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE = {
  arch,
  burst,
  circle,
  cloud,
  clover,
  cookie,
  flower,
  gem,
  hexagon,
  pill,
} satisfies Record<AssistantAvatarShape, string>;
