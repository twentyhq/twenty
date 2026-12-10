import { type BarChartDatum } from '@ui/components/charts/internal/bar-chart/types/BarChartDatum';
import { type BarChartEnrichedKey } from '@ui/components/charts/internal/bar-chart/types/BarChartEnrichedKey';
import { type BarPosition } from '@ui/components/charts/internal/bar-chart/types/BarPosition';
import { type BarPositionContext } from '@ui/components/charts/internal/bar-chart/utils/computeBarPositionContext';
import { buildBars } from '@ui/components/charts/internal/bar-chart/utils/buildBars';
import {
  computeGroupedBarLayout,
  getGroupedBarDimensions,
} from '@ui/components/charts/internal/bar-chart/utils/getGroupedBarDimensions';

type ComputeGroupedBarPositionsParams = {
  ctx: BarPositionContext;
  data: BarChartDatum[];
  indexBy: string;
  keys: string[];
  enrichedKeysMap: Map<string, BarChartEnrichedKey>;
  innerPadding: number;
  shouldRoundFreeEndMap: Map<string, boolean> | null;
  includeZeroValues?: boolean;
};

export const computeGroupedBarPositions = ({
  ctx,
  data,
  indexBy,
  keys,
  enrichedKeysMap,
  innerPadding,
  shouldRoundFreeEndMap,
  includeZeroValues = false,
}: ComputeGroupedBarPositionsParams): BarPosition[] => {
  const groupedLayout = computeGroupedBarLayout(ctx, innerPadding);
  return buildBars({
    ctx,
    data,
    indexBy,
    keys,
    enrichedKeysMap,
    shouldRoundFreeEndMap,
    includeZeroValues,
    getDimensions: ({ ctx, categoryStart, keyIndex, value, stackState }) => ({
      dimensions: getGroupedBarDimensions({
        ctx,
        layout: groupedLayout,
        categoryStart,
        keyIndex,
        value,
      }),
      nextStackState: stackState,
    }),
  });
};
