import { type Meta, type StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fireEvent, fn, userEvent, within } from 'storybook/test';

import {
  IconBuildingSkyscraper,
  IconCurrencyDollar,
  IconTag,
  IconTrash,
  IconX,
} from '@ui/icon';
import { Dropdown } from '@ui/components/navigation/Dropdown/Dropdown';
import { Tag } from '@ui/primitives/data-display/Tag/Tag';
import { ComponentDecorator } from '@ui/testing';

import { FilterChip } from '../FilterChip';

const meta: Meta<typeof FilterChip.Root> = {
  title: 'UI/Components/Input/FilterChip',
  component: FilterChip.Root,
  decorators: [ComponentDecorator],
};

export default meta;

type Story = StoryObj<typeof FilterChip.Root>;

const onRemove = fn();

export const Display: Story = {
  render: () => (
    <FilterChip.Root aria-label="ARR filter">
      <FilterChip.Property startIcon={<IconCurrencyDollar />}>
        ARR
      </FilterChip.Property>
      <FilterChip.Operator>≥</FilterChip.Operator>
      <FilterChip.Value>$1,000,000</FilterChip.Value>
      <FilterChip.Action aria-label="Remove filter" onClick={onRemove}>
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
};

export const DisplayInteraction: Story = {
  ...Display,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const group = canvas.getByRole('group', { name: 'ARR filter' });

    const segments = within(group).getAllByRole('button');

    await expect(group.getBoundingClientRect().height).toBe(24);
    await expect(segments.map((segment) => segment.textContent)).toEqual([
      'ARR',
      '≥',
      '$1,000,000',
      '',
    ]);
    for (const segment of segments) {
      await expect(segment).toHaveAttribute('data-variant', 'ghost');
      await expect(segment).toHaveAttribute('data-color', 'neutral');
      await expect(segment).toHaveAttribute('data-size', 'sm');
    }

    await userEvent.tab();
    await expect(
      getComputedStyle(canvas.getByRole('button', { name: 'ARR' }))
        .outlineOffset,
    ).toBe('-2px');

    await userEvent.click(
      canvas.getByRole('button', { name: 'Remove filter' }),
    );
    await expect(onRemove).toHaveBeenCalledTimes(1);
  },
};

export const SelectValue: Story = {
  render: () => (
    <FilterChip.Root aria-label="Industry filter">
      <FilterChip.Property startIcon={<IconTag />}>
        Industry
      </FilterChip.Property>
      <FilterChip.Operator>is</FilterChip.Operator>
      <FilterChip.Value>
        <Tag color="blue">SaaS</Tag>
      </FilterChip.Value>
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
};

export const WithoutValue: Story = {
  render: () => (
    <FilterChip.Root aria-label="Domain filter">
      <FilterChip.Property startIcon={<IconBuildingSkyscraper />}>
        Domain
      </FilterChip.Property>
      <FilterChip.Operator>is empty</FilterChip.Operator>
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
};

export const LongLabels: Story = {
  render: () => (
    <FilterChip.Root aria-label="Main competitor filter">
      <FilterChip.Property startIcon={<IconBuildingSkyscraper />}>
        Main competitor in the last quarter
      </FilterChip.Property>
      <FilterChip.Operator>contains</FilterChip.Operator>
      <FilterChip.Value>
        Acme, Globex, Initech, Umbrella Corporation, Stark Industries
      </FilterChip.Value>
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const name of [/Main competitor/, /Acme/]) {
      await expect(
        canvas.getByRole('button', { name }).getBoundingClientRect().width,
      ).toBeLessThanOrEqual(200);
    }
  },
};

const InlineValueFilterChip = () => {
  const [value, setValue] = useState('bob');

  return (
    <FilterChip.Root aria-label="Created by filter">
      <FilterChip.Property startIcon={<IconBuildingSkyscraper />}>
        Created by
      </FilterChip.Property>
      <FilterChip.Operator>contains</FilterChip.Operator>
      <FilterChip.Input
        aria-label="Created by value"
        placeholder="Value"
        value={value}
        onValueChange={setValue}
      />
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  );
};

export const InlineValue: Story = {
  render: () => <InlineValueFilterChip />,
};

export const InlineValueInteraction: Story = {
  ...InlineValue,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('textbox', { name: 'Created by value' });
    const initialWidth = input.getBoundingClientRect().width;

    await userEvent.click(input);
    await expect(input).toHaveProperty('selectionStart', 0);
    await expect(input).toHaveProperty('selectionEnd', 'bob'.length);
    await userEvent.keyboard('{ArrowRight} marley');

    await expect(input).toHaveValue('bob marley');
    await expect(input.getBoundingClientRect().width).toBeGreaterThan(
      initialWidth,
    );
    await expect(
      canvas
        .getByRole('group', { name: 'Created by filter' })
        .getBoundingClientRect().height,
    ).toBe(24);

    fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
    await expect(input).toHaveFocus();

    for (const key of ['{Enter}', '{Escape}']) {
      await userEvent.click(input);
      await userEvent.keyboard(key);
      await expect(input).not.toHaveFocus();
    }
  },
};

export const InvalidValue: Story = {
  render: () => (
    <FilterChip.Root aria-label="Creation date filter">
      <FilterChip.Property startIcon={<IconTag />}>
        Creation date
      </FilterChip.Property>
      <FilterChip.Operator>is after</FilterChip.Operator>
      <FilterChip.Input
        aria-label="Creation date value"
        aria-invalid
        value="2026-13"
      />
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
};

export const Danger: Story = {
  render: () => (
    <FilterChip.Root aria-label="Deleted filter" color="danger">
      <FilterChip.Property startIcon={<IconTrash />} disabled>
        Deleted
      </FilterChip.Property>
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  ),
};

export const DangerInteraction: Story = {
  ...Danger,
  play: async ({ canvasElement }) => {
    for (const segment of within(canvasElement).getAllByRole('button')) {
      await expect(segment).toHaveAttribute('data-color', 'danger');
    }
  },
};

export const FixedSegments: Story = {
  render: () => (
    <FilterChip.Root aria-label="Archived filter">
      <FilterChip.Property startIcon={<IconTag />} disabled>
        Archived
      </FilterChip.Property>
      <FilterChip.Operator disabled>is</FilterChip.Operator>
      <FilterChip.Value>True</FilterChip.Value>
    </FilterChip.Root>
  ),
};

export const FixedSegmentsInteraction: Story = {
  ...FixedSegments,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const name of ['Archived', 'is']) {
      const segment = canvas.getByRole('button', { name });

      await expect(segment).toBeDisabled();
      await expect(getComputedStyle(segment).opacity).toBe('1');
    }
  },
};

export const NarrowRow: Story = {
  render: () => (
    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', width: 320 }}>
      <InlineValueFilterChip />
      <InlineValueFilterChip />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [firstRemoveButton] = canvas.getAllByRole('button', {
      name: 'Remove filter',
    });
    const [, secondPropertyButton] = canvas.getAllByRole('button', {
      name: 'Created by',
    });

    await expect(firstRemoveButton?.getBoundingClientRect().right).toBeLessThan(
      secondPropertyButton?.getBoundingClientRect().left ?? 0,
    );
  },
};

const OPERATORS = [
  { value: 'contains', label: 'Contains' },
  { value: 'doesNotContain', label: "Doesn't contain" },
  { value: 'isEmpty', label: 'Is empty' },
];

const OperatorMenuFilterChip = () => {
  const [operator, setOperator] = useState('contains');
  const operatorLabel =
    OPERATORS.find(({ value }) => value === operator)?.label ?? '';

  return (
    <FilterChip.Root aria-label="Name filter">
      <FilterChip.Property startIcon={<IconBuildingSkyscraper />}>
        Name
      </FilterChip.Property>
      <Dropdown.Root type="picker">
        <Dropdown.Trigger
          render={<FilterChip.Operator>{operatorLabel}</FilterChip.Operator>}
        />
        <Dropdown.Content aria-label="Name conditions" width={240}>
          <Dropdown.Section>
            <Dropdown.SelectionGroup
              aria-label="Conditions"
              value={operator}
              closeOnSelect={false}
              onValueChange={(value) => setOperator(value ?? operator)}
            >
              {OPERATORS.map(({ value, label }) => (
                <Dropdown.OptionItem key={value} value={value}>
                  {label}
                </Dropdown.OptionItem>
              ))}
            </Dropdown.SelectionGroup>
          </Dropdown.Section>
        </Dropdown.Content>
      </Dropdown.Root>
      <FilterChip.Action aria-label="Remove filter">
        <IconX />
      </FilterChip.Action>
    </FilterChip.Root>
  );
};

export const OperatorMenu: Story = {
  render: () => <OperatorMenuFilterChip />,
};

export const OperatorMenuInteraction: Story = {
  ...OperatorMenu,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.click(canvas.getByRole('button', { name: 'Contains' }));
    await userEvent.click(
      await body.findByRole('option', { name: "Doesn't contain" }),
    );

    await canvas.findByRole('button', { name: "Doesn't contain" });
  },
};
