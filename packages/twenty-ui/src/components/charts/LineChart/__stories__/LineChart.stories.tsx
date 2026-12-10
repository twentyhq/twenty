import { type Meta, type StoryObj } from '@storybook/react-vite';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { LineChart } from '@ui/components/charts';
import { A11Y_DEFER_COLOR_CONTRAST, ComponentDecorator } from '@ui/testing';

const SIGNUPS_BY_MONTH = [
  { month: 'Jan', organic: 120, paid: 80 },
  { month: 'Feb', organic: 150, paid: 95 },
  { month: 'Mar', organic: 140, paid: 130 },
  { month: 'Apr', organic: 190, paid: 110 },
  { month: 'May', organic: 230, paid: 160 },
  { month: 'Jun', organic: 260, paid: 175 },
];

const SIGNUP_SERIES = [
  { key: 'organic', label: 'Organic' },
  { key: 'paid', label: 'Paid' },
];

const meta: Meta<typeof LineChart> = {
  id: 'ui-components-charts-linechart',
  title: 'UI/Components/Charts/LineChart',
  component: LineChart,
  decorators: [ComponentDecorator],
  parameters: {
    container: { width: 560, height: 320 },
    a11y: A11Y_DEFER_COLOR_CONTRAST,
  },
  args: {
    data: SIGNUPS_BY_MONTH,
    categoryKey: 'month',
    series: SIGNUP_SERIES,
    categoryAxisLabel: 'Month',
    valueAxisLabel: 'Signups',
  },
  argTypes: {
    className: { control: false },
    render: { control: false },
    formatValue: { control: false },
    onCategoryClick: { control: false },
  },
};

export default meta;

type Story = StoryObj<typeof LineChart>;

export const Display: Story = {};

export const Stacked: Story = {
  args: { stacked: true },
};

export const WithoutArea: Story = {
  args: { showArea: false, showValueLabels: true },
};

export const ChartColor: Story = {
  args: { color: 'orange' },
};

export const Gaps: Story = {
  args: {
    data: [
      { month: 'Jan', organic: 120 },
      { month: 'Feb', organic: 150 },
      { month: 'Mar', organic: null },
      { month: 'Apr', organic: 190 },
      { month: 'May', organic: 230 },
    ],
    series: [{ key: 'organic', label: 'Organic', color: 'green' }],
    showLegend: false,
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
    const paid = await canvas.findByText('Paid');

    await userEvent.click(paid);

    await waitFor(() =>
      expect(paid.closest('[data-hidden]')).toBeInTheDocument(),
    );
  },
};
