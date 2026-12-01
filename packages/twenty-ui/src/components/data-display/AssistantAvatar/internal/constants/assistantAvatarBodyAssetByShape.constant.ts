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

// Eye depth is measured from the projected eye centers in percent of the avatar size.
export const ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE = {
  arch: { image: arch, eyeDepth: 29 },
  burst: { image: burst, eyeDepth: 25 },
  circle: { image: circle, eyeDepth: 40 },
  cloud: { image: cloud, eyeDepth: 30 },
  clover: { image: clover, eyeDepth: 31 },
  cookie: { image: cookie, eyeDepth: 29 },
  flower: { image: flower, eyeDepth: 30 },
  gem: { image: gem, eyeDepth: 31 },
  hexagon: { image: hexagon, eyeDepth: 28 },
  pill: { image: pill, eyeDepth: 27 },
} satisfies Record<AssistantAvatarShape, { image: string; eyeDepth: number }>;
