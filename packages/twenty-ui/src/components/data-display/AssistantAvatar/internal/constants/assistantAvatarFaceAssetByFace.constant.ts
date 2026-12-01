import defaultFace from '../assets/face-default.webp?url';
import happy from '../assets/face-happy.webp?url';
import smallLove from '../assets/face-love-small.webp?url';
import smallSurprised from '../assets/face-surprised-small.webp?url';
import love from '../assets/face-love.webp?url';
import sleepy from '../assets/face-sleepy.webp?url';
import surprised from '../assets/face-surprised.webp?url';
import wink from '../assets/face-wink.webp?url';
import { type AssistantAvatarFace } from '../../types/AssistantAvatarFace';

export const ASSISTANT_AVATAR_FACE_ASSET_BY_FACE = {
  default: defaultFace,
  happy,
  curious: defaultFace,
  playful: happy,
  love,
  sleepy,
  surprised,
  wink,
} satisfies Record<AssistantAvatarFace, string>;

export const SMALL_ASSISTANT_AVATAR_FACE_ASSET_BY_FACE = {
  ...ASSISTANT_AVATAR_FACE_ASSET_BY_FACE,
  love: smallLove,
  surprised: smallSurprised,
};
