import { type ComponentProps } from 'react';

import { type BooleanValue } from '../src/components/data-display/BooleanValue/BooleanValue';

export const BOOLEAN_VALUE_PROP_DESCRIPTIONS = {
  value:
    'Value to display. null and undefined keep the row height but show nothing.',
  trueLabel: 'Label shown next to the check icon. Pass a translated string.',
  falseLabel: 'Label shown next to the cross icon. Pass a translated string.',
  className: 'CSS class applied to the root.',
  style: 'Inline styles applied to the root.',
  render: 'Replaces the root element while preserving its contents.',
} satisfies Partial<Record<keyof ComponentProps<typeof BooleanValue>, string>>;
