import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { PieChart } from '@ui/components/charts';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const DEALS_BY_STAGE = [
  { category: 'Qualification', value: 18 },
  { category: 'Proposal', value: 11 },
  { category: 'Negotiation', value: 7 },
  { category: 'Won', value: 5 },
];

const meta: Meta<typeof PieChart> = {
  id: 'ui-components-charts-piechart',
  title: 'UI/Components/Charts/PieChart',
  component: PieChart,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 480, height: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    data: DEALS_BY_STAGE,
  },
  argTypes: {
    className: { control: false },
    render: { control: false },
    formatValue: { control: false },
    onCategoryClick: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof PieChart>;

export const Display: Story = {};

export const CenterMetric: Story = {
  args: { centerValue: '41', centerLabel: 'Deals' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    // The center fades in from opacity 0.
    await waitFor(() => {
      expect(canvas.getByText('41')).toBeVisible();
      expect(canvas.getByText('Deals')).toBeVisible();
    });
  },
};

export const ValueLabels: Story = {
  args: { showValueLabels: true },
};

export const CategoryLabels: Story = {
  args: { showCategoryLabels: true, showLegend: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => {
      expect(canvas.getByText('Qualification')).toBeVisible();
      expect(canvas.getByText('Won')).toBeVisible();
    });
  },
};

export const SliceColors: Story = {
  args: {
    data: [
      { category: 'Won', value: 5, color: 'green' },
      { category: 'Lost', value: 3, color: 'red' },
    ],
  },
};

export const ChartColor: Story = {
  args: { color: 'blue' },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('svg g path')).toBeInTheDocument(),
    );

    const ring = canvasElement.querySelector('svg g path');

    if (ring === null) {
      throw new Error('Expected the empty ring');
    }

    await userEvent.hover(ring);

    await waitFor(() =>
      expect(within(document.body).getByText('No data')).toBeVisible(),
    );
  },
};

export const CategoryClick: Story = {
  args: { onCategoryClick: fn() },
  play: async ({ args, canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector('svg g path')).toBeInTheDocument(),
    );

    const slice = canvasElement.querySelector('svg g path');

    if (slice === null) {
      throw new Error('Expected a pie slice');
    }

    await userEvent.click(slice);

    await waitFor(() => expect(args.onCategoryClick).toHaveBeenCalledOnce());
  },
};
