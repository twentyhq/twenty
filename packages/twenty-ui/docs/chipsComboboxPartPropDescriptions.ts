import { type ChipsComboboxChipProps } from '../src/primitives/input/ChipsCombobox/types/ChipsComboboxChipProps';
import { type ChipsComboboxInputProps } from '../src/primitives/input/ChipsCombobox/types/ChipsComboboxInputProps';
import { type ChipsComboboxRootProps } from '../src/primitives/input/ChipsCombobox/types/ChipsComboboxRootProps';
import { INPUT_PROP_DESCRIPTIONS } from './inputPropDescriptions';

export const CHIPS_COMBOBOX_PART_PROP_DESCRIPTIONS = {
  Root: {
    chipKeys:
      'Keys of the rendered chips, in visual order. Each `ChipsCombobox.Chip` uses one of these keys.',
    onRemoveChips:
      'Called with the keys to remove, from the keyboard or a chip remove button. The caller owns the chip list.',
    selection:
      'Controlled selection. Pass `null` for no selection; omit to let the component own it.',
    onSelectionChange:
      'Called with the next selection, or `null` when it is cleared.',
    getSelectionAnnouncement:
      'Returns the text announced to screen readers when the selection changes. Omit to stay silent.',
    getRemovalAnnouncement:
      'Returns the text announced to screen readers after chips are removed. Omit to stay silent.',
    disabled:
      'Disables the input and remove buttons, and ignores chip keys and clicks.',
    readOnly:
      'Shows the chips without remove buttons and ignores chip keys and clicks.',
    children: 'The chips, followed by `ChipsCombobox.Input`.',
    className: 'CSS class applied to the group root.',
    style: 'Inline styles applied to the group root.',
    ref: 'Ref forwarded to the group root div.',
    render:
      'Customizes the group root, for example an Autocomplete input group. Forward its props and ref.',
  } satisfies Partial<Record<keyof ChipsComboboxRootProps, string>>,
  Chip: {
    chipKey: 'Key of this chip in the root `chipKeys`.',
    removeLabel:
      'Accessible name of the remove button. The button is rendered only when this is set.',
    isInvalid: 'Shows the chip in the danger style.',
    selectOnClick:
      'Selects the chip on a plain click. Set false when the click belongs to the caller, such as opening a menu; Cmd, Ctrl and Shift clicks still select.',
    startElement: 'Content before the label, such as an avatar.',
    maxWidth: 'Maximum chip width in pixels; longer labels are truncated.',
    children: 'Chip label.',
    className: 'CSS class applied to the chip.',
    style: 'Inline styles applied to the chip.',
    ref: 'Ref forwarded to the chip div.',
    render: 'Customizes the chip element. Forward its props and ref.',
  } satisfies Partial<Record<keyof ChipsComboboxChipProps, string>>,
  Input: {
    placeholder: 'Text shown after the last chip while the input is empty.',
    disabled: 'Disables the input. Defaults to the root `disabled` value.',
    readOnly:
      'Makes the input read-only. Defaults to the root `readOnly` value.',
    hasFocusRing:
      'Set false to hide the focus outline when the surrounding field already shows focus. Defaults to true.',
    size: INPUT_PROP_DESCRIPTIONS.size,
    textAlign: INPUT_PROP_DESCRIPTIONS.textAlign,
    ref: INPUT_PROP_DESCRIPTIONS.ref,
    onValueChange: INPUT_PROP_DESCRIPTIONS.onValueChange,
    render:
      'Customizes the input. To add suggestions, pass `ChipsCombobox.Input` to the `render` prop of `Autocomplete.Input` instead.',
  } satisfies Partial<Record<keyof ChipsComboboxInputProps, string>>,
};
