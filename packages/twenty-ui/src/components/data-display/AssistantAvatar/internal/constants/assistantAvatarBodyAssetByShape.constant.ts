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
  arch: { image: arch, eyeDepthX: 25, eyeDepthY: 29 },
  burst: { image: burst, eyeDepthX: 23, eyeDepthY: 25 },
  circle: { image: circle, eyeDepthX: 36, eyeDepthY: 40 },
  cloud: { image: cloud, eyeDepthX: 27, eyeDepthY: 30 },
  clover: { image: clover, eyeDepthX: 29, eyeDepthY: 32 },
  cookie: { image: cookie, eyeDepthX: 26, eyeDepthY: 29 },
  flower: { image: flower, eyeDepthX: 27, eyeDepthY: 30 },
  gem: { image: gem, eyeDepthX: 28, eyeDepthY: 31 },
  hexagon: { image: hexagon, eyeDepthX: 25, eyeDepthY: 28 },
  pill: { image: pill, eyeDepthX: 21, eyeDepthY: 27 },
} satisfies Record<
  AssistantAvatarShape,
  { image: string; eyeDepthX: number; eyeDepthY: number }
>;
