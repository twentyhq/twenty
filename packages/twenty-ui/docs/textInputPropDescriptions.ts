import { type ComponentProps } from 'react';

import { type TextInput } from '../src/components/input/TextInput/TextInput';

export const TEXT_INPUT_PROP_DESCRIPTIONS = {
  label: 'Label shown above the input. Required fields add an asterisk.',
  hint: 'Help text shown under the input and announced as its description.',
  error:
    'Error message shown under the field. Also turns the input border red and hides the right icon.',
  noErrorHelper: 'Keeps the error border but hides the error message.',
  value: 'Current text.',
  onChange:
    'Called with the new text. Whitespace-only text is reported as an empty string.',
  placeholder: 'Hint shown when the input is empty.',
  type: 'Native input type. A password input gets a show and hide button.',
  sizeVariant: 'Height of the input: 20px, 24px, 28px or 32px.',
  fullWidth: 'Stretches the field to the width of its container.',
  width: 'Fixed input width in pixels.',
  autoGrow: 'Sizes the input to its text, up to the width of its container.',
  LeftIcon: 'Icon shown inside the input, before the text.',
  RightIcon: 'Icon shown inside the input, after the text.',
  onRightIconClick: 'Makes the right icon clickable.',
  leftAdornment: 'Fixed text attached before the input, such as a protocol.',
  rightAdornment: 'Fixed text attached after the input, such as a domain.',
  inheritFontStyles:
    'Uses the font family, size and weight of the surrounding text.',
  ignorePasswordManagers:
    'Adds the opt-out attributes of common password managers.',
  inputProps:
    'Native props, ref and event handlers merged into the input element.',
  textClickOutsideId:
    'Value of the data-click-outside-id attribute set on the field root.',
  dataTestId: 'Test ID set on the input element.',
  required: 'Marks the input as required and adds an asterisk to the label.',
  disabled: 'Disables the input.',
  readOnly: 'Shows the value without letting the user edit it.',
  autoFocus: 'Focuses the input when mounted.',
  autoComplete: 'Native autocomplete hint.',
  maxLength: 'Maximum number of characters.',
  tabIndex: 'Tab order of the input.',
  className: 'CSS class applied to the field root.',
  'aria-label': 'Accessible name when there is no label.',
} satisfies Partial<Record<keyof ComponentProps<typeof TextInput>, string>>;
