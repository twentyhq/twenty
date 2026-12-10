import { renderHook } from '@testing-library/react';

import { useLineChartData } from '@ui/components/charts/internal/line-chart/hooks/useLineChartData';
import { type GraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/types/GraphColorRegistry';
import { type GraphColorScheme } from '@ui/utilities/color/internal/chart-palette/types/GraphColorScheme';
import { type ThemeColor } from '@ui/theme';

const createScheme = (name: ThemeColor): GraphColorScheme => ({
  name,
  solid: `${name}Solid`,
  variations: Array.from(
    { length: 12 },
    (_, index) => `${name}${index + 1}`,
  ) as GraphColorScheme['variations'],
});

const colorRegistry: GraphColorRegistry = {
  blue: createScheme('blue'),
  green: createScheme('green'),
  purple: createScheme('purple'),
};

const data = [
  {
    key: 'won deals',
    label: 'Won deals',
    data: [
      { x: 'Jan', y: 1 },
      { x: 'Feb', y: 2 },
    ],
  },
  {
    key: 'lost',
    label: 'Lost',
    color: 'purple' as const,
    data: [{ x: 'Jan', y: 3 }],
  },
];

describe('useLineChartData', () => {
  it('should convert visible series to nivo series with their colors', () => {
    const { result } = renderHook(() =>
      useLineChartData({
        data,
        colorRegistry,
        id: 'chart',
        hiddenKeys: ['lost'],
      }),
    );

    expect(result.current.nivoData).toEqual([
      { id: 'won deals', data: data[0]?.data },
    ]);
    expect(result.current.colors).toEqual(['greenSolid']);
    expect(result.current.legendItems.map(({ color }) => color)).toEqual([
      'greenSolid',
      'purpleSolid',
    ]);
  });

  it('should build area fill ids that are safe in url references', () => {
    const { result } = renderHook(() =>
      useLineChartData({
        data,
        colorRegistry,
        id: 'chart',
        hiddenKeys: [],
      }),
    );

    expect(result.current.enrichedSeries[0]?.areaFillId).toBe(
      'areaFill-chart-won_deals-0',
    );
  });
});
