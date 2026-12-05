import { type ComponentProps } from 'react';

import { type LinkifiedText } from '../src/components/data-display/LinkifiedText/LinkifiedText';

export const LINKIFIED_TEXT_PROP_DESCRIPTIONS = {
  children:
    'Plain text. http and https URLs become links that open in a new tab; empty text renders nothing.',
  className: 'CSS class applied to the text root.',
  style: 'Inline styles applied to the text root.',
  render: 'Replaces the span root element while preserving its contents.',
} satisfies Partial<Record<keyof ComponentProps<typeof LinkifiedText>, string>>;
