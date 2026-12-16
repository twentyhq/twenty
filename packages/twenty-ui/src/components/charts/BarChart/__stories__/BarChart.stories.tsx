import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { BarChart } from '@ui/components/charts';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const REVENUE_BY_QUARTER = [
  { quarter: 'Q1', newBusiness: 42000, expansion: 12000, renewal: 30000 },
  { quarter: 'Q2', newBusiness: 51000, expansion: 18000, renewal: 32000 },
  { quarter: 'Q3', newBusiness: 38000, expansion: 21000, renewal: 35000 },
  { quarter: 'Q4', newBusiness: 64000, expansion: 25000, renewal: 37000 },
];

const REVENUE_SERIES = [
  { key: 'newBusiness', label: 'New business' },
  { key: 'expansion', label: 'Expansion' },
  { key: 'renewal', label: 'Renewal' },
];

const meta: Meta<typeof BarChart> = {
  id: 'ui-components-charts-barchart',
  title: 'UI/Components/Charts/BarChart',
  component: BarChart,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 560, height: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    data: REVENUE_BY_QUARTER,
    categoryKey: 'quarter',
    series: REVENUE_SERIES,
    categoryAxisLabel: 'Quarter',
    valueAxisLabel: 'Revenue',
  },
  argTypes: {
    className: { control: false },
    render: { control: false },
    formatValue: { control: false },
    onCategoryClick: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof BarChart>;

export const Display: Story = {};

export const Stacked: Story = {
  args: { stacked: true, showValueLabels: true },
};

export const Horizontal: Story = {
  args: { layout: 'horizontal' },
};

export const SeriesColor: Story = {
  args: {
    series: [{ key: 'newBusiness', label: 'New business', color: 'turquoise' }],
    showLegend: false,
    showValueLabels: true,
  },
};

export const ChartColor: Story = {
  args: { color: 'purple', stacked: true },
};

export const CustomFormat: Story = {
  args: {
    series: [{ key: 'newBusiness', label: 'New business' }],
    showValueLabels: true,
    formatValue: (value, context) =>
      context === 'axis'
        ? `$${value / 1000}k`
        : `$${value.toLocaleString('en-US')}`,
  },
};

export const Empty: Story = {
  args: { data: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByText('No data')).toBeVisible();
  },
};

export const LegendToggle: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const expansion = await canvas.findByText('Expansion');

    await userEvent.click(expansion);

    await waitFor(() =>
      expect(expansion.closest('[data-hidden]')).toBeInTheDocument(),
    );

    await userEvent.click(expansion);

    await waitFor(() =>
      expect(expansion.closest('[data-hidden]')).not.toBeInTheDocument(),
    );
  },
};
