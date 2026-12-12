import { type AssistantAvatarProps } from '../src/components/assistant-avatar/AssistantAvatar/types/AssistantAvatarProps';

export const ASSISTANT_AVATAR_PROP_DESCRIPTIONS = {
  shape: 'Body shape of the assistant character.',
  color:
    'Theme palette used for the body and face. Follows the surrounding light or dark theme.',
  face: 'Expression displayed over the body.',
  size: 'Width and height in pixels: 14, 16, 20, 24, or 40.',
  activity:
    'Visual state of the avatar. Idle adds occasional gestures. Busy pulses the eyes and turns the head.',
  followsPointer: 'Lets the eyes lead as the head follows the mouse.',
  isAnimated:
    'Compatibility alias. True selects idle and false selects static when activity is omitted.',
  'aria-label':
    'Accessible name for a standalone character. Adds the image role; omit it beside a visible name.',
  'aria-labelledby':
    'ID of an element naming a standalone character. Adds the image role.',
  'aria-hidden':
    'Explicitly hides or exposes the character. Takes precedence over the name-based default.',
  className: 'CSS class applied to the span root.',
  style:
    'Inline styles applied to the root. Explicit styles override its dimensions and palette defaults.',
} satisfies Partial<Record<keyof AssistantAvatarProps, string>>;
