import { type ComponentProps } from 'react';

import { type SelectInput } from '../src/components/input/SelectInput/SelectInput';

export const SELECT_INPUT_PROP_DESCRIPTIONS = {
  label: 'Label shown above the select and linked to it.',
  description:
    'Help text shown under the select. Hidden while an error is shown.',
  error:
    'Error message shown under the select. When set, the field is marked invalid.',
  options:
    'Choices shown in the popup. Each has a value, a label and an optional disabled flag.',
  value: 'Selected value. Pass null when nothing is selected.',
  defaultValue: 'Initial value when the select owns its state.',
  onValueChange: 'Called with the value of the chosen option.',
  placeholder: 'Hint shown when nothing is selected.',
  name: 'Field name submitted with a form.',
  size: 'Visual size of the select.',
  disabled: 'Disables the select and dims the label.',
  className: 'Class applied to the trigger.',
  ref: 'Ref to the trigger button.',
} satisfies Partial<Record<keyof ComponentProps<typeof SelectInput>, string>>;
