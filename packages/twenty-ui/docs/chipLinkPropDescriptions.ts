import { type ComponentProps } from 'react';

import { type ChipLink } from '../src/components/data-display/ChipLink/ChipLink';

export const CHIP_LINK_PROP_DESCRIPTIONS = {
  href: 'Link destination. Values without a scheme get https; unsafe protocols render the chip without an href.',
  children:
    'Visible label, also the accessible name. An empty or missing label renders nothing.',
  color: 'Chip text color.',
  startElement: 'Content before the label, such as an icon.',
  dir: 'Direction of the chip and its label. Use ltr for phone numbers and other values that must not be mirrored.',
  onClick:
    'Called on click after propagation stops, so surrounding rows and cells do not also react. Call preventDefault to handle the destination yourself.',
  target: 'Browsing context for the link.',
  rel: 'Link relationship.',
  className: 'CSS class applied to the link root.',
  style: 'Inline styles applied to the link root.',
  render: 'Replaces the link root element, for example with a router link.',
} satisfies Partial<Record<keyof ComponentProps<typeof ChipLink>, string>>;
