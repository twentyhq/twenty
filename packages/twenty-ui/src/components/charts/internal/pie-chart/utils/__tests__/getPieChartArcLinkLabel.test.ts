import { type ComputedDatum } from '@nivo/pie';

import { type PieChartDataItemWithColor } from '@ui/components/charts/internal/pie-chart/types/PieChartDataItem';
import { type PieChartEnrichedData } from '@ui/components/charts/internal/pie-chart/types/PieChartEnrichedData';
import { getPieChartArcLinkLabel } from '@ui/components/charts/internal/pie-chart/utils/getPieChartArcLinkLabel';

const colorScheme: PieChartEnrichedData['colorScheme'] = {
  name: 'blue',
  solid: '#solid',
  variations: [
    '#v0',
    '#v1',
    '#v2',
    '#v3',
    '#v4',
    '#v5',
    '#v6',
    '#v7',
    '#v8',
    '#v9',
    '#v10',
    '#v11',
  ],
};

const enrichedData: PieChartEnrichedData[] = [
  { key: 'Won', value: 30, percentage: 75, colorScheme },
  { key: 'Lost', value: 10, percentage: 25, colorScheme },
];

const createDatum = ({
  key,
  value,
}: {
  key: string;
  value: number;
}): ComputedDatum<PieChartDataItemWithColor> => ({
  id: `chart:${key}`,
  label: key,
  hidden: false,
  arc: {
    index: 0,
    startAngle: 0,
    endAngle: 0,
    angle: 0,
    angleDeg: 0,
    padAngle: 0,
    innerRadius: 0,
    outerRadius: 0,
    thickness: 0,
  },
  color: '#color',
  formattedValue: String(value),
  value,
  data: { key, value },
});

const formatValue = (value: number) => `€${value}`;

describe('getPieChartArcLinkLabel', () => {
  it('shows the category alone', () => {
    expect(
      getPieChartArcLinkLabel({
        datum: createDatum({ key: 'Won', value: 30 }),
        enrichedData,
        formatValue,
        showCategoryLabels: true,
        showValueLabels: false,
      }),
    ).toBe('Won');
  });

  it('shows the value and share alone', () => {
    expect(
      getPieChartArcLinkLabel({
        datum: createDatum({ key: 'Won', value: 30 }),
        enrichedData,
        formatValue,
        showCategoryLabels: false,
        showValueLabels: true,
      }),
    ).toBe('€30 (75.0%)');
  });

  it('joins the category and the value when both are shown', () => {
    expect(
      getPieChartArcLinkLabel({
        datum: createDatum({ key: 'Lost', value: 10 }),
        enrichedData,
        formatValue,
        showCategoryLabels: true,
        showValueLabels: true,
      }),
    ).toBe('Lost · €10 (25.0%)');
  });

  it('falls back to the raw value for a slice outside the enriched data', () => {
    expect(
      getPieChartArcLinkLabel({
        datum: createDatum({ key: 'Other', value: 4 }),
        enrichedData,
        formatValue,
        showCategoryLabels: false,
        showValueLabels: true,
      }),
    ).toBe('4');
  });
});
