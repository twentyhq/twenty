import { convertRowsToLineSeries } from '@ui/components/charts/internal/line-chart/utils/convertRowsToLineSeries';

describe('convertRowsToLineSeries', () => {
  it('should build one series per key in row order', () => {
    const result = convertRowsToLineSeries({
      data: [
        { month: 'Jan', won: 3, lost: 1 },
        { month: 'Feb', won: null },
      ],
      categoryKey: 'month',
      series: [{ key: 'won', label: 'Won', color: 'green' }, { key: 'lost' }],
    });

    expect(result).toEqual([
      {
        key: 'won',
        label: 'Won',
        color: 'green',
        data: [
          { x: 'Jan', y: 3 },
          { x: 'Feb', y: null },
        ],
      },
      {
        key: 'lost',
        label: 'lost',
        color: undefined,
        data: [{ x: 'Jan', y: 1 }],
      },
    ]);
  });
});
