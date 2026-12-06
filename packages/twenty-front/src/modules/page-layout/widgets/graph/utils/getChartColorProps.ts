import { type GraphColor } from '@/page-layout/widgets/graph/types/GraphColor';
import { type GraphColorMode } from '@/page-layout/widgets/graph/types/GraphColorMode';
import { isDefined } from 'twenty-shared/utils';
import { type ThemeColor } from 'twenty-ui/theme';

type ColoredItem = { color?: GraphColor };

const toThemeColor = (color: GraphColor | undefined): ThemeColor | undefined =>
  color === 'auto' ? undefined : color;

// An explicit widget color is shaded per item by the chart, so it moves from
// the items to the chart-level color.
export const getChartColorProps = <TItem extends ColoredItem>({
  colorMode,
  items,
}: {
  colorMode: GraphColorMode;
  items: TItem[];
}): {
  color: ThemeColor | undefined;
  items: (Omit<TItem, 'color'> & { color?: ThemeColor })[];
} => {
  if (colorMode === 'explicitSingleColor') {
    return {
      color: items.map((item) => toThemeColor(item.color)).find(isDefined),
      items: items.map(({ color: _color, ...item }) => item),
    };
  }

  return {
    color: undefined,
    items: items.map((item) => ({ ...item, color: toThemeColor(item.color) })),
  };
};
