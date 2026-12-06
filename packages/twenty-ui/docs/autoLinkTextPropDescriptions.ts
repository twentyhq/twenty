import { type ComponentProps } from 'react';

import { type AutoLinkText } from '../src/components/data-display/AutoLinkText/AutoLinkText';

export const AUTO_LINK_TEXT_PROP_DESCRIPTIONS = {
  children:
    'Plain text. http and https URLs become links that open in a new tab; empty text renders nothing.',
  className: 'CSS class applied to the text root.',
  style: 'Inline styles applied to the text root.',
  render: 'Replaces the span root element while preserving its contents.',
} satisfies Partial<Record<keyof ComponentProps<typeof AutoLinkText>, string>>;
