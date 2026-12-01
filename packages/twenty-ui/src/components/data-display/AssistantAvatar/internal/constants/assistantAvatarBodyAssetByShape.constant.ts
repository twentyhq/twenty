import archTurn from '../assets/turn-arch.webp?url';
import arch from '../assets/body-arch.webp?url';
import burstTurn from '../assets/turn-burst.webp?url';
import burst from '../assets/body-burst.webp?url';
import circleTurn from '../assets/turn-circle.webp?url';
import circle from '../assets/body-circle.webp?url';
import cloudTurn from '../assets/turn-cloud.webp?url';
import cloud from '../assets/body-cloud.webp?url';
import cloverTurn from '../assets/turn-clover.webp?url';
import clover from '../assets/body-clover.webp?url';
import cookieTurn from '../assets/turn-cookie.webp?url';
import cookie from '../assets/body-cookie.webp?url';
import flowerTurn from '../assets/turn-flower.webp?url';
import flower from '../assets/body-flower.webp?url';
import gemTurn from '../assets/turn-gem.webp?url';
import gem from '../assets/body-gem.webp?url';
import hexagonTurn from '../assets/turn-hexagon.webp?url';
import hexagon from '../assets/body-hexagon.webp?url';
import pillTurn from '../assets/turn-pill.webp?url';
import pill from '../assets/body-pill.webp?url';
import { type AssistantAvatarShape } from '../../types/AssistantAvatarShape';

export const ASSISTANT_AVATAR_BODY_ASSET_BY_SHAPE = {
  arch: { front: arch, turn: archTurn, eyeDepth: '31%' },
  burst: { front: burst, turn: burstTurn, eyeDepth: '26%' },
  circle: { front: circle, turn: circleTurn, eyeDepth: '42%' },
  cloud: { front: cloud, turn: cloudTurn, eyeDepth: '32%' },
  clover: { front: clover, turn: cloverTurn, eyeDepth: '33%' },
  cookie: { front: cookie, turn: cookieTurn, eyeDepth: '30%' },
  flower: { front: flower, turn: flowerTurn, eyeDepth: '32%' },
  gem: { front: gem, turn: gemTurn, eyeDepth: '33%' },
  hexagon: { front: hexagon, turn: hexagonTurn, eyeDepth: '30%' },
  pill: { front: pill, turn: pillTurn, eyeDepth: '30%' },
} satisfies Record<
  AssistantAvatarShape,
  { front: string; turn: string; eyeDepth: string }
>;
