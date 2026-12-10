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

const won: PieChartEnrichedData = {
  key: 'Won',
  value: 30,
  percentage: 75,
  colorScheme,
};

const formatValue = (value: number) => `€${value}`;

describe('getPieChartArcLinkLabel', () => {
  it('shows the category alone', () => {
    expect(
      getPieChartArcLinkLabel({
        item: won,
        formatValue,
        showCategoryLabels: true,
        showValueLabels: false,
      }),
    ).toBe('Won');
  });

  it('shows the value and share alone', () => {
    expect(
      getPieChartArcLinkLabel({
        item: won,
        formatValue,
        showCategoryLabels: false,
        showValueLabels: true,
      }),
    ).toBe('€30 (75.0%)');
  });

  it('joins the category and the value when both are shown', () => {
    expect(
      getPieChartArcLinkLabel({
        item: won,
        formatValue,
        showCategoryLabels: true,
        showValueLabels: true,
      }),
    ).toBe('Won · €30 (75.0%)');
  });
});
