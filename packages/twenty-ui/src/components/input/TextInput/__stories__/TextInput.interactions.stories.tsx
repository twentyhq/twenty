import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Text } from '@ui/primitives/typography/Text/Text';
import { ComponentDecorator } from '@ui/testing';

import { TextInput } from '../TextInput';
import { type TextInputProps } from '../types/TextInputProps';

const Render = (args: TextInputProps) => {
  const [value, setValue] = useState(args.value);
  const handleChange = (text: string) => {
    args.onChange?.(text);
    setValue(text);
  };

  return <TextInput {...args} value={value} onChange={handleChange} />;
};

const meta: Meta<typeof TextInput> = {
  id: 'ui-input-textinput-interactions',
  title: 'UI/Components/Input/TextInput/Interactions',
  component: TextInput,
  tags: ['!autodocs'],
  decorators: [ComponentDecorator],
  render: Render,
};

export default meta;
type Story = StoryObj<typeof TextInput>;

export const KeepsErrorBelowTheField: Story = {
  args: {
    value: 'moblank',
    label: 'Subdomain',
    hint: 'Choose your workspace address',
    rightAdornment: '.twenty.com',
    error: 'Subdomain already taken',
    fullWidth: true,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Subdomain' });
    const hint = canvas.getByText('Choose your workspace address');
    const errorMessage = canvas.getByText('Subdomain already taken');

    await expect(errorMessage).toBeVisible();
    await expect(
      errorMessage.getBoundingClientRect().top,
    ).toBeGreaterThanOrEqual(input.getBoundingClientRect().bottom);
    await expect(
      errorMessage.getBoundingClientRect().top,
    ).toBeGreaterThanOrEqual(hint.getBoundingClientRect().bottom);
  },
};

export const ForwardsNativeInputProps: Story = {
  args: {
    label: 'Address',
    hint: 'Use your full address.',
    value: '',
    onChange: fn(),
    onFocus: fn(),
    onKeyDown: fn(),
    inputProps: {
      id: 'native-address-input',
      role: 'combobox',
      'aria-controls': 'address-options',
      'aria-describedby': 'address-field-context',
      onChange: fn(),
      onFocus: fn(),
      onKeyDown: fn(),
    },
  },
  render: (args) => (
    <>
      <Text id="address-field-context">Your billing location.</Text>
      <Render {...args} />
    </>
  ),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox', { name: 'Address' });

    expect(input).toHaveAttribute('id', 'native-address-input');
    expect(input).toHaveAttribute('aria-controls', 'address-options');
    expect(input).toHaveAccessibleDescription(
      'Your billing location. Use your full address.',
    );

    await userEvent.click(canvas.getByText('Address'));

    expect(input).toHaveFocus();
    expect(args.onFocus).toHaveBeenCalledTimes(1);
    expect(args.inputProps?.onFocus).toHaveBeenCalledTimes(1);

    await userEvent.type(input, 'Paris');

    expect(input).toHaveValue('Paris');
    expect(args.onChange).toHaveBeenLastCalledWith('Paris');
    expect(args.inputProps?.onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ target: input }),
    );
    expect(args.onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 's' }),
    );
    expect(args.inputProps?.onKeyDown).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 's' }),
    );
  },
};
