import { type ComponentProps } from 'react';

import { type TextLink } from '../src/components/data-display/TextLink/TextLink';

export const TEXT_LINK_PROP_DESCRIPTIONS = {
  href: 'Link destination. Values without a scheme get https; unsafe protocols render the text without an href.',
  children: 'Link content, also the accessible name.',
  target: 'Browsing context for the link.',
  rel: 'Link relationship.',
  className: 'CSS class applied to the link root.',
  style: 'Inline styles applied to the link root.',
  render: 'Replaces the link root element, for example with a router link.',
} satisfies Partial<Record<keyof ComponentProps<typeof TextLink>, string>>;
