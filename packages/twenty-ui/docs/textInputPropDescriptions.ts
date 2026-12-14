import { type ComponentProps } from 'react';

import { type TextInput } from '../src/components/input/TextInput/TextInput';
import { INPUT_PROP_DESCRIPTIONS } from './inputPropDescriptions';

export const TEXT_INPUT_PROP_DESCRIPTIONS = {
  label: 'Label shown above the input and linked to it.',
  description:
    'Help text shown under the input. Hidden while an error is shown.',
  error:
    'Error message shown under the input. When set, the field is marked invalid.',
  value: 'Current text.',
  onValueChange: 'Called with the new text.',
  onChange: 'Native input change event handler.',
  ref: 'Ref to the native input element.',
  size: 'Visual size of the input.',
  textAlign: INPUT_PROP_DESCRIPTIONS.textAlign,
  placeholder: 'Hint shown when the input is empty.',
  disabled: 'Disables the input and dims the label.',
  className: 'Class applied to the input.',
  hasFocusRing: 'Shows the focus border. Error styling remains visible.',
} satisfies Partial<Record<keyof ComponentProps<typeof TextInput>, string>>;
