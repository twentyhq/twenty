import {
  convertLineChartSeriesToRows,
  LINE_CHART_CATEGORY_KEY,
} from '@/page-layout/widgets/graph/graph-widget-line-chart/utils/convertLineChartSeriesToRows';

describe('convertLineChartSeriesToRows', () => {
  it('merges series by x in order of first appearance', () => {
    expect(
      convertLineChartSeriesToRows([
        {
          key: 'won',
          label: 'Won',
          data: [
            { x: 'Jan', y: 1 },
            { x: 'Feb', y: null },
          ],
        },
        {
          key: 'lost',
          label: 'Lost',
          data: [
            { x: 'Feb', y: 2 },
            { x: 'Mar', y: 3 },
          ],
        },
      ]),
    ).toEqual([
      { [LINE_CHART_CATEGORY_KEY]: 'Jan', won: 1 },
      { [LINE_CHART_CATEGORY_KEY]: 'Feb', won: null, lost: 2 },
      { [LINE_CHART_CATEGORY_KEY]: 'Mar', lost: 3 },
    ]);
  });
});
