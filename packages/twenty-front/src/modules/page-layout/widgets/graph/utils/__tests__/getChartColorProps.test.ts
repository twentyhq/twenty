import { getChartColorProps } from '@/page-layout/widgets/graph/utils/getChartColorProps';

describe('getChartColorProps', () => {
  it('moves an explicit widget color to the chart level', () => {
    expect(
      getChartColorProps({
        colorMode: 'explicitSingleColor',
        items: [
          { key: 'a', color: 'purple' },
          { key: 'b', color: 'purple' },
        ],
      }),
    ).toEqual({ color: 'purple', items: [{ key: 'a' }, { key: 'b' }] });
  });

  it('keeps per-item colors and drops auto', () => {
    expect(
      getChartColorProps({
        colorMode: 'selectFieldOptionColors',
        items: [
          { key: 'a', color: 'green' },
          { key: 'b', color: 'auto' },
          { key: 'c' },
        ],
      }),
    ).toEqual({
      color: undefined,
      items: [
        { key: 'a', color: 'green' },
        { key: 'b', color: undefined },
        { key: 'c', color: undefined },
      ],
    });
  });
});
