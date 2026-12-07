import { renderHook } from '@testing-library/react';

import { useBarChartData } from '@ui/components/charts/internal/bar-chart/hooks/useBarChartData';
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

describe('useBarChartData', () => {
  it('should build legend items with series labels and colors', () => {
    const { result } = renderHook(() =>
      useBarChartData({
        series: [
          { key: 'sales', label: 'Sales', color: 'green' },
          { key: 'costs' },
        ],
        colorRegistry,
        hiddenKeys: [],
      }),
    );

    expect(result.current.legendItems).toEqual([
      { id: 'sales', label: 'Sales', color: 'greenSolid' },
      { id: 'costs', label: 'costs', color: 'blueSolid' },
    ]);
  });

  it('should leave hidden keys out of the visible keys only', () => {
    const { result } = renderHook(() =>
      useBarChartData({
        series: [{ key: 'sales' }, { key: 'costs' }],
        colorRegistry,
        hiddenKeys: ['costs'],
      }),
    );

    expect(result.current.visibleKeys).toEqual(['sales']);
    expect(result.current.enrichedKeys.map(({ key }) => key)).toEqual([
      'sales',
    ]);
    expect(result.current.enrichedKeysMap.has('costs')).toBe(true);
    expect(result.current.legendItems).toHaveLength(2);
  });

  it('should shade the chart color for series without their own color', () => {
    const { result } = renderHook(() =>
      useBarChartData({
        series: [{ key: 'a' }, { key: 'b' }],
        colorRegistry,
        chartColor: 'purple',
        hiddenKeys: [],
      }),
    );

    const [first, second] = result.current.enrichedKeys;

    expect(first?.colorScheme.name).toBe('purple');
    expect(second?.colorScheme.name).toBe('purple');
    expect(first?.colorScheme.solid).not.toBe(second?.colorScheme.solid);
  });
});
