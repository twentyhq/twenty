import { type ComponentProps } from 'react';

import { type IconChevronExpand } from '../src/icon/components/IconChevronExpand';

export const ICON_CHEVRON_EXPAND_PROP_DESCRIPTIONS = {
  isExpanded: 'Whether the container the chevron controls is open.',
  variant:
    'toggle points down and turns up when open. disclosure points to the inline end and turns down when open.',
  size: 'Width and height in pixels.',
  stroke: 'Stroke width of the chevron.',
  color: 'Stroke color of the chevron.',
  className:
    'Class applied to the SVG. The icon is always hidden from assistive technology.',
} satisfies Partial<
  Record<keyof ComponentProps<typeof IconChevronExpand>, string>
>;
