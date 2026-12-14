import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, within } from 'storybook/test';

import { Input, InputGroup } from '@ui/primitives/input';
import { DirectionProvider } from '@ui/primitives/layout/DirectionProvider/DirectionProvider';
import { Text } from '@ui/primitives/typography/Text/Text';
import { ComponentDecorator } from '@ui/testing';

import { PhoneCountryPicker } from '../PhoneCountryPicker';
import { PHONE_COUNTRY_OPTIONS } from './phoneCountryOptions';
import { PhoneCountryPickerExample } from './PhoneCountryPickerExample';
import { PHONE_COUNTRY_PICKER_STORY_A11Y_PARAMETERS } from './phoneCountryPickerStoryA11yParameters';
import { testDisabledPhoneCountryPicker } from './testDisabledPhoneCountryPicker';
import { testPhoneCountryCallingCodeDirection } from './testPhoneCountryCallingCodeDirection';
import { testPhoneCountryNullSelection } from './testPhoneCountryNullSelection';
import { testPhoneCountrySelection } from './testPhoneCountrySelection';

const meta: Meta<typeof PhoneCountryPickerExample> = {
  id: 'ui-input-phonecountrypicker',
  title: 'UI/Components/Input/PhoneCountryPicker',
  component: PhoneCountryPickerExample,
  render: (args) => (
    <PhoneCountryPickerExample
      key={args.initialValue}
      // oxlint-disable-next-line react/jsx-props-no-spreading
      {...args}
    />
  ),
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 320 },
    a11y: PHONE_COUNTRY_PICKER_STORY_A11Y_PARAMETERS,
  },
};

export default meta;
type Story = StoryObj<typeof PhoneCountryPickerExample>;

export const Display: Story = {
  args: {
    countries: [
      { value: 'FR', label: 'France', callingCode: '33', flag: '🇫🇷' },
      { value: 'GB', label: 'United Kingdom', callingCode: '44', flag: '🇬🇧' },
      { value: 'US', label: 'United States', callingCode: '1', flag: '🇺🇸' },
    ],
    searchLabel: 'Search countries',
    emptyLabel: 'No countries found',
  },
};

export const SmallInputGroup: Story = {
  render: () => (
    <InputGroup
      role="group"
      aria-label="Phone number"
      size="sm"
      startElement={
        <PhoneCountryPicker
          aria-label="Phone country"
          countries={PHONE_COUNTRY_OPTIONS}
          defaultValue="FR"
        />
      }
    >
      <Input aria-label="Phone number" />
    </InputGroup>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'Phone number' });
    const trigger = canvas.getByRole('button', { name: 'Phone country' });
    await expect(trigger.getBoundingClientRect().height).toBe(
      group.getBoundingClientRect().height,
    );
  },
};

export const Default: Story = {
  args: { onValueChange: fn() },
  play: testPhoneCountrySelection,
};

export const Compound: Story = {
  args: { composition: 'compound', controlled: true, onValueChange: fn() },
  play: testPhoneCountrySelection,
};

export const Dark: Story = {
  args: { onValueChange: fn() },
  globals: { colorScheme: 'dark' },
  play: testPhoneCountrySelection,
};

export const International: Story = {
  args: { initialValue: null, onValueChange: fn() },
  play: testPhoneCountryNullSelection,
};

export const Disabled: Story = {
  args: { disabled: true, onValueChange: fn() },
  play: testDisabledPhoneCountryPicker,
};

export const RightToLeft: Story = {
  render: (args) => (
    <DirectionProvider direction="rtl">
      <Text dir="rtl">
        <PhoneCountryPickerExample
          key={args.initialValue}
          // oxlint-disable-next-line react/jsx-props-no-spreading
          {...args}
        />
      </Text>
    </DirectionProvider>
  ),
  play: testPhoneCountryCallingCodeDirection,
};
