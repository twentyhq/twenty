import { type ComponentProps } from 'react';

import { type TintedIconTile } from '../src/components/data-display/TintedIconTile/TintedIconTile';

export const TINTED_ICON_TILE_PROP_DESCRIPTIONS = {
  icon: 'Decorative icon content. The caller controls its dimensions and stroke.',
  backgroundColor:
    'Theme palette name used to derive the tile background shade. Invalid names use the default theme color.',
  iconColor:
    'Theme palette name used to derive the icon shade. Defaults to backgroundColor.',
  className: 'CSS class applied to the tile root.',
  style: 'Inline styles override tile geometry and palette defaults.',
  render:
    'Replaces the div root while preserving icon content and native props.',
} satisfies Partial<
  Record<keyof ComponentProps<typeof TintedIconTile>, string>
>;
