import { type ComponentProps } from 'react';

import { type FilterChip } from '../src/components/input/FilterChip/FilterChip';
import { INPUT_PROP_DESCRIPTIONS } from './inputPropDescriptions';
import { LIGHT_BUTTON_PROP_DESCRIPTIONS } from './lightButtonPropDescriptions';
import { LIGHT_ICON_BUTTON_PROP_DESCRIPTIONS } from './lightIconButtonPropDescriptions';

export const FILTER_CHIP_PART_PROP_DESCRIPTIONS = {
  Root: {
    'aria-label':
      'Accessible name of the group, such as "Stage filter". Use aria-labelledby to reference existing text instead.',
    color:
      'neutral for regular filters, or danger for a filter that needs attention, such as one showing deleted records.',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Root>, string>
  >,
  Property: {
    ...LIGHT_BUTTON_PROP_DESCRIPTIONS,
    children: 'Name of the filtered property.',
    startIcon: 'Decorative icon displayed before the property name.',
    disabled:
      'Shows the property as fixed text. The segment keeps its full contrast and does not react to hover or press.',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Property>, string>
  >,
  Operator: {
    ...LIGHT_BUTTON_PROP_DESCRIPTIONS,
    children: 'Condition label, such as "is" or "contains".',
    disabled:
      'Shows the condition as fixed text. The segment keeps its full contrast and does not react to hover or press.',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Operator>, string>
  >,
  Value: {
    ...LIGHT_BUTTON_PROP_DESCRIPTIONS,
    children: 'Selected value, as text or as content such as a Tag.',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Value>, string>
  >,
  Input: {
    ...INPUT_PROP_DESCRIPTIONS,
    value: 'Controlled text value. The input grows and shrinks with it.',
    placeholder:
      'Text shown while the value is empty. It also sets the width of the empty input.',
    'aria-label':
      'Accessible name of the input. A placeholder does not replace it.',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Input>, string>
  >,
  Action: {
    ...LIGHT_ICON_BUTTON_PROP_DESCRIPTIONS,
    'aria-label':
      'Accessible name describing the action, such as "Remove filter".',
  } satisfies Partial<
    Record<keyof ComponentProps<typeof FilterChip.Action>, string>
  >,
};
