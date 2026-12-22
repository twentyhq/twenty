import { RecordFilterChip } from '@/object-record/record-filter/components/RecordFilterChip';
import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { RecordFilterOperand } from 'twenty-shared/types';
import { IconCurrencyDollar, IconTarget } from 'twenty-ui/icon';
import { ComponentDecorator } from 'twenty-ui/testing';

const meta: Meta<typeof RecordFilterChip> = {
  title: 'Modules/ObjectRecord/RecordFilter/RecordFilterChip',
  component: RecordFilterChip,
  decorators: [ComponentDecorator],
  args: {
    fieldLabel: 'Name',
    operand: RecordFilterOperand.CONTAINS,
    valueLabel: 'acme',
    Icon: IconTarget,
    isEditorOpen: false,
    onClick: fn(),
    onRemove: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof RecordFilterChip>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    for (const name of ['Name', 'contains', 'acme']) {
      await userEvent.click(await canvas.findByRole('button', { name }));
    }

    await expect(args.onClick).toHaveBeenCalledTimes(3);
  },
};

export const Remove: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole('button', { name: 'Remove Name filter' }),
    );

    await expect(args.onRemove).toHaveBeenCalledTimes(1);
    await expect(args.onClick).not.toHaveBeenCalled();
  },
};

export const SymbolOperand: Story = {
  args: {
    fieldLabel: 'Amount',
    operand: RecordFilterOperand.GREATER_THAN_OR_EQUAL,
    valueLabel: '100',
    Icon: IconCurrencyDollar,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole('button', { name: 'Greater than or equal' }),
    ).toHaveTextContent('≥');
  },
};

export const LongLabels: Story = {
  args: {
    fieldLabel: 'Company → Annual recurring revenue owner',
    valueLabel: 'A value that is much longer than the chip can show',
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);

    await userEvent.hover(await canvas.findByText(args.valueLabel));

    await expect(await body.findByRole('tooltip')).toHaveTextContent(
      args.valueLabel,
    );
  },
};

export const WithoutValue: Story = {
  args: {
    operand: RecordFilterOperand.IS_EMPTY,
    valueLabel: '',
  },
};
