import { renderHook } from '@testing-library/react';

import { usePieChartData } from '@ui/components/charts/internal/pie-chart/hooks/usePieChartData';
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

describe('usePieChartData', () => {
  it('should compute shares over every slice, hidden ones included', () => {
    const { result } = renderHook(() =>
      usePieChartData({
        data: [
          { key: 'Won', value: 30 },
          { key: 'Lost', value: 10, color: 'green' },
        ],
        colorRegistry,
        hiddenKeys: ['Lost'],
      }),
    );

    expect(result.current.enrichedData).toHaveLength(1);
    expect(result.current.enrichedData[0]).toMatchObject({
      key: 'Won',
      percentage: 75,
    });
    expect(result.current.legendItems).toEqual([
      { id: 'Won', label: 'Won', color: 'greenSolid' },
      { id: 'Lost', label: 'Lost', color: 'greenSolid' },
    ]);
  });
});
