import { type GraphColorRegistry } from '@ui/utilities/color/internal/chart-palette/types/GraphColorRegistry';
import { getColorScheme } from '@ui/utilities/color/internal/chart-palette/utils/getColorScheme';

describe('getColorScheme', () => {
  const mockRegistry: GraphColorRegistry = {
    blue: {
      name: 'blue',
      solid: '#solidBlue',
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
    },
    green: {
      name: 'green',
      solid: '#solidGreen',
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
    },
    red: {
      name: 'red',
      solid: '#solidRed',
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
    },
  };

  const alphabeticalRankByKey = new Map([
    ['alpha', 0],
    ['beta', 1],
    ['gamma', 2],
  ]);

  it('should use the series color when it is in the registry', () => {
    const result = getColorScheme({
      registry: mockRegistry,
      seriesColor: 'blue',
      chartColor: 'green',
      colorKey: 'alpha',
      alphabeticalRankByKey,
    });

    expect(result).toEqual(mockRegistry.blue);
  });

  it('should assign palette colors by alphabetical rank', () => {
    const names = ['alpha', 'beta', 'gamma'].map(
      (colorKey) =>
        getColorScheme({
          registry: mockRegistry,
          colorKey,
          alphabeticalRankByKey,
        }).name,
    );

    expect(names).toEqual(['blue', 'green', 'red']);
  });

  it('should fall back to the palette when the series color is unknown', () => {
    const result = getColorScheme({
      registry: mockRegistry,
      seriesColor: 'purple',
      colorKey: 'beta',
      alphabeticalRankByKey,
    });

    expect(result.name).toBe('green');
  });

  it('should shade the chart color by alphabetical rank', () => {
    const first = getColorScheme({
      registry: mockRegistry,
      chartColor: 'green',
      colorKey: 'alpha',
      alphabeticalRankByKey,
    });
    const last = getColorScheme({
      registry: mockRegistry,
      chartColor: 'green',
      colorKey: 'gamma',
      alphabeticalRankByKey,
    });

    expect(first.name).toBe('green');
    expect(first.variations).toEqual(mockRegistry.green?.variations);
    expect(first.solid).not.toBe(last.solid);
  });

  it('should throw when the color key has no alphabetical rank', () => {
    expect(() =>
      getColorScheme({
        registry: mockRegistry,
        colorKey: 'missing',
        alphabeticalRankByKey,
      }),
    ).toThrow('Missing alphabetical rank for color key "missing"');
  });
});
