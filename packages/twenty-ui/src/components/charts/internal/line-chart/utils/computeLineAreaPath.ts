import { area, curveMonotoneX, type CurveFactory } from 'd3-shape';
import { isDefined } from '@ui/utilities/utils/isDefined';

import { type ComputedSeries, type LineSeries } from '@nivo/line';

type ComputeLineAreaPathParams = {
  currentSeries: Pick<ComputedSeries<LineSeries>, 'data'>;
  previousStackedSeries?: Pick<ComputedSeries<LineSeries>, 'data'> | null;
  baseline: number;
  curve?: CurveFactory;
};

export const computeLineAreaPath = ({
  currentSeries,
  previousStackedSeries,
  baseline,
  curve = curveMonotoneX,
}: ComputeLineAreaPathParams) => {
  type PositionData = (typeof currentSeries.data)[number];

  const areaGenerator = area<PositionData>()
    .defined((d) => isDefined(d.position.x) && isDefined(d.position.y))
    .x((d) => d.position.x ?? 0)
    .y1((d) => d.position.y ?? 0)
    .y0((_, index) => {
      if (isDefined(previousStackedSeries)) {
        const previousPoint = previousStackedSeries.data[index];
        if (isDefined(previousPoint) && isDefined(previousPoint.position.y)) {
          return previousPoint.position.y;
        }
      }
      return baseline;
    })
    .curve(curve);

  return areaGenerator(currentSeries.data);
};
