import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useChartColors } from '@ui/utilities/color/hooks/useChartColors';
import { useTheme } from '@ui/theme';

const renderChartColors = (options: Parameters<typeof useChartColors>[0]) =>
  renderHook(() => ({
    colors: useChartColors(options),
    theme: useTheme(),
  })).result.current;

describe('useChartColors', () => {
  it('walks the default palette without a chart color', () => {
    const { colors, theme } = renderChartColors({ count: 3 });

    expect(colors).toEqual([
      { colorName: 'blue', value: theme.color.blue8 },
      { colorName: 'purple', value: theme.color.purple8 },
      { colorName: 'turquoise', value: theme.color.turquoise8 },
    ]);
  });

  it('shades the chart color from light to dark', () => {
    const { colors, theme } = renderChartColors({ count: 3, color: 'green' });

    expect(colors).toEqual([
      { colorName: 'green', value: theme.color.green4 },
      { colorName: 'green', value: theme.color.green6 },
      { colorName: 'green', value: theme.color.green8 },
    ]);
  });

  it('uses the solid chart color for a single series', () => {
    const { colors, theme } = renderChartColors({ count: 1, color: 'green' });

    expect(colors).toEqual([{ colorName: 'green', value: theme.color.green8 }]);
  });

  it('returns no colors for no series', () => {
    expect(renderChartColors({ count: 0 }).colors).toEqual([]);
  });
});
