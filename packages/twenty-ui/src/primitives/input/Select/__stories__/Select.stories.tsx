import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useId, useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  A11Y_DEFER_COLOR_CONTRAST,
  CatalogDecorator,
  type CatalogStory,
  ComponentDecorator,
} from '@ui/testing';

import { Select } from '../Select';
import { SelectExample } from './SelectExample';
import { type SelectExampleProps } from './SelectExampleProps';
import { SELECT_ITEMS } from './selectItems';
import { waitForSelectPopup } from './waitForSelectPopup';

const meta: Meta<typeof SelectExample> = {
  title: 'UI/Input/Select',
  component: SelectExample,
};

export default meta;
type Story = StoryObj<typeof SelectExample>;

export const Display: Story = {
  decorators: [ComponentDecorator],
  parameters: { container: { width: 320 } },
  args: { defaultValue: 'normal' },
  render: (args) => <SelectDisplayExample {...args} />,
};

export const Default: Story = {
  decorators: [ComponentDecorator],
  parameters: { container: { width: 240, height: 200 } },
  args: { defaultValue: 'apple' },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox', {
      name: 'Fruit',
    });
    await expect(trigger).toHaveTextContent('Apple');
    await expect(trigger.querySelector('svg')).toHaveStyle({
      color: getComputedStyle(trigger)
        .getPropertyValue('--t-font-color-tertiary')
        .trim(),
    });
    await userEvent.click(trigger);
    const popup = await waitForSelectPopup(canvasElement);
    await expect(
      within(popup).getByRole('option', { name: 'Apple' }),
    ).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(
      within(popup).getByRole('option', { name: 'Cherry' }),
    );
    await waitFor(() => expect(popup).not.toBeVisible());
    await expect(trigger).toHaveTextContent('Cherry');
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

const SelectDisplayExample = ({
  size,
  container,
  side,
  sideOffset = 8,
  align = 'start',
  alignItemWithTrigger = false,
  ...props
}: SelectExampleProps) => (
  <Select.Root name="priority" {...props} items={PRIORITIES}>
    <Select.Trigger size={size} aria-label="Priority">
      <Select.Value placeholder="Choose a priority" />
      <Select.Icon />
    </Select.Trigger>
    <Select.Portal container={container}>
      <Select.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignItemWithTrigger={alignItemWithTrigger}
      >
        <Select.Popup>
          {PRIORITIES.map(({ value, label }) => (
            <Select.Item key={value} value={value}>
              <Select.ItemText>{label}</Select.ItemText>
              <Select.ItemIndicator />
            </Select.Item>
          ))}
        </Select.Popup>
      </Select.Positioner>
    </Select.Portal>
  </Select.Root>
);

export const Placeholder: Story = {
  ...Default,
  args: {},
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox');
    await expect(trigger).toHaveTextContent('Choose a fruit');
    await expect(trigger).toHaveAttribute('data-placeholder');
    await userEvent.click(trigger);
    const popup = await waitForSelectPopup(canvasElement);
    await userEvent.click(within(popup).getByRole('option', { name: 'Apple' }));
    await waitFor(() => expect(popup).not.toBeVisible());
    await expect(trigger).toHaveTextContent('Apple');
    await expect(trigger).not.toHaveAttribute('data-placeholder');
  },
};

export const Multiple: Story = {
  ...Default,
  args: { multiple: true, defaultValue: ['apple'] },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('combobox');
    await userEvent.click(trigger);
    const popup = await waitForSelectPopup(canvasElement);
    await expect(popup).toHaveAttribute('aria-multiselectable', 'true');
    const apple = within(popup).getByRole('option', { name: 'Apple' });
    const cherry = within(popup).getByRole('option', { name: 'Cherry' });
    await userEvent.click(cherry);
    await expect(popup).toBeVisible();
    await expect(apple).toHaveAttribute('aria-selected', 'true');
    await expect(cherry).toHaveAttribute('aria-selected', 'true');
    await expect(trigger).toHaveTextContent('Apple, Cherry');
    await userEvent.click(apple);
    await expect(apple).toHaveAttribute('aria-selected', 'false');
    await expect(trigger).toHaveTextContent('Cherry');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(popup).not.toBeVisible());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const Grouped: Story = {
  ...Default,
  render: () => (
    <Select.Root items={SELECT_ITEMS} defaultValue="apple">
      <Select.Trigger aria-label="Fruit">
        <Select.Value />
        <Select.Icon />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          align="start"
          sideOffset={8}
          alignItemWithTrigger={false}
        >
          <Select.Popup>
            <Select.Group>
              <Select.GroupLabel>Everyday</Select.GroupLabel>
              <Select.Item value="apple">
                <Select.ItemText>Apple</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
              <Select.Item value="cherry">
                <Select.ItemText>Cherry</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            </Select.Group>
            <Select.Separator />
            <Select.Group>
              <Select.GroupLabel>Tropical</Select.GroupLabel>
              <Select.Item value="dragon-fruit">
                <Select.ItemText>Dragon fruit</Select.ItemText>
                <Select.ItemIndicator />
              </Select.Item>
            </Select.Group>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  ),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('combobox'));
    const popup = await waitForSelectPopup(canvasElement);
    await expect(
      within(popup).getByRole('group', { name: 'Everyday' }),
    ).toBeVisible();
    await expect(
      within(popup).getByRole('group', { name: 'Tropical' }),
    ).toBeVisible();
    await expect(within(popup).getByRole('presentation')).toBeVisible();
  },
};

const SelectCatalogCell = ({
  size,
  disabled,
  multiple,
  defaultOpen,
}: SelectExampleProps) => {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const triggerId = useId();

  return (
    <div
      ref={setContainer}
      data-select-catalog=""
      style={{ width: 180, height: defaultOpen ? 180 : 40 }}
    >
      <Select.Root
        items={SELECT_ITEMS}
        value={multiple ? ['apple', 'cherry'] : 'apple'}
        multiple={multiple}
        disabled={disabled}
        open={defaultOpen}
        modal={false}
      >
        <Select.Trigger id={triggerId} size={size} aria-label="Fruit">
          <Select.Value />
          <Select.Icon />
        </Select.Trigger>
        <Select.Portal container={container}>
          <Select.Positioner
            align="start"
            sideOffset={8}
            alignItemWithTrigger={false}
          >
            <Select.Popup>
              {SELECT_ITEMS.map(({ value, label }) => (
                <Select.Item
                  key={value}
                  value={value}
                  disabled={value === 'banana'}
                >
                  <Select.ItemText>{label}</Select.ItemText>
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
};

export const Catalog: CatalogStory<Story, typeof SelectExample> = {
  render: (args) => <SelectCatalogCell {...args} />,
  decorators: [CatalogDecorator],
  parameters: {
    a11y: {
      ...A11Y_DEFER_COLOR_CONTRAST,
      config: {
        rules: [
          ...A11Y_DEFER_COLOR_CONTRAST.config.rules,
          {
            id: 'aria-hidden-focus',
            // Simultaneously open selects keep Base UI's focus sentinels active.
            selector:
              '[aria-hidden="true"]:not([data-select-catalog] [data-base-ui-focus-guard])',
          },
        ],
      },
    },
    catalog: {
      dimensions: [
        {
          name: 'size',
          values: ['sm', 'md'],
          props: (size: SelectExampleProps['size']) => ({ size }),
        },
        {
          name: 'state',
          values: ['default', 'disabled', 'open', 'multiple'],
          props: (state: string) => ({
            disabled: state === 'disabled',
            defaultOpen: state === 'open' || state === 'multiple',
            multiple: state === 'multiple',
          }),
        },
      ],
      options: { elementContainer: { style: { width: 180 } } },
    },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => {
      const popups = within(canvasElement).getAllByRole('listbox');
      expect(popups).toHaveLength(4);
      for (const popup of popups) {
        expect(getComputedStyle(popup).opacity).toBe('1');
      }
    });
  },
};

export const CatalogDark: CatalogStory<Story, typeof SelectExample> = {
  ...Catalog,
  tags: ['!autodocs'],
  globals: { colorScheme: 'dark' },
};
