import { type TextAreaProps } from '../src/components/input/TextArea/types/TextAreaProps';
import { TEXTAREA_PROP_DESCRIPTIONS } from './textareaPropDescriptions';

export const TEXT_AREA_FIELD_PROP_DESCRIPTIONS = {
  label: 'Label shown above the textarea and linked to it.',
  description: 'Help text shown below the textarea until an error is shown.',
  error:
    'Marks the field invalid and replaces the help text with this message.',
  rows: 'Initial number of visible lines.',
  autoResize: TEXTAREA_PROP_DESCRIPTIONS.autoResize,
  maxRows: TEXTAREA_PROP_DESCRIPTIONS.maxRows,
  value: 'Current text for a controlled field.',
  defaultValue: 'Initial text for an uncontrolled field.',
  onValueChange: TEXTAREA_PROP_DESCRIPTIONS.onValueChange,
  onChange: 'Native textarea change event handler.',
  ref: TEXTAREA_PROP_DESCRIPTIONS.ref,
  placeholder: 'Hint shown when the textarea is empty.',
  disabled: 'Disables the textarea and dims the label.',
  size: 'Visual size of the textarea.',
  className: 'Class applied to the textarea.',
} satisfies Partial<Record<keyof TextAreaProps, string>>;
