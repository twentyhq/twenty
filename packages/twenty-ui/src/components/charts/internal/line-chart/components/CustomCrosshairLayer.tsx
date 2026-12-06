import { LINE_CHART_CONSTANTS } from '@ui/components/charts/internal/line-chart/constants/LineChartConstants';
import { type LineSeries, type Point } from '@nivo/line';
import { animated, useSpring } from '@react-spring/web';
import { type MouseEvent, useCallback, useMemo } from 'react';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { useTheme } from '@ui/theme';

export type SliceHoverData = {
  sliceX: number;
  mouseY: number;
  nearestSlice: {
    xValue: string;
    points: Point<LineSeries>[];
    x: number;
  };
  closestPoint: Point<LineSeries>;
  svgRect: DOMRect;
};

type CustomCrosshairLayerProps = {
  crosshairX: number | null;
  points: readonly Point<LineSeries>[];
  innerHeight: number;
  innerWidth: number;
  marginLeft: number;
  marginTop: number;
  onSliceHover: (data: SliceHoverData) => void;
  onSliceClick?: (data: SliceHoverData) => void;
  onRectLeave: (relatedTarget: EventTarget | null) => void;
};

export const CustomCrosshairLayer = ({
  crosshairX,
  points,
  innerHeight,
  innerWidth,
  marginLeft,
  marginTop,
  onSliceHover,
  onSliceClick,
  onRectLeave,
}: CustomCrosshairLayerProps) => {
  const theme = useTheme();

  const crosshairSpring = useSpring({
    from: { x: crosshairX ?? 0, opacity: 0 },
    to: { x: crosshairX ?? 0, opacity: 0.5 },
    config: {
      tension: LINE_CHART_CONSTANTS.CROSSHAIR_TRANSITION_STIFFNESS,
      friction: LINE_CHART_CONSTANTS.CROSSHAIR_TRANSITION_DAMPING,
    },
  });

  const slices = useMemo(() => {
    const sliceMap = new Map<string, Point<LineSeries>[]>();

    points.forEach((point) => {
      const key = String(point.data.x ?? '');
      if (!sliceMap.has(key)) {
        sliceMap.set(key, []);
      }
      sliceMap.get(key)?.push(point);
    });

    return Array.from(sliceMap.entries())
      .map(([xValue, slicePoints]) => ({
        xValue,
        points: slicePoints,
        x: slicePoints[0]?.x ?? 0,
      }))
      .sort((sliceA, sliceB) => sliceA.x - sliceB.x);
  }, [points]);

  const buildSliceData = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      const svgRect =
        event.currentTarget.ownerSVGElement?.getBoundingClientRect();
      if (!isDefined(svgRect)) {
        return null;
      }

      const mouseX = event.clientX - svgRect.left - marginLeft;
      const mouseY = event.clientY - svgRect.top - marginTop;

      const nearestSlice = slices.reduce((nearest, slice) => {
        const currentDistance = Math.abs(slice.x - mouseX);
        const nearestDistance = Math.abs(nearest.x - mouseX);
        return currentDistance < nearestDistance ? slice : nearest;
      });

      const closestPoint = nearestSlice.points.reduce(
        (closestPointCandidate, pointCandidate) => {
          const currentDistance = Math.abs(pointCandidate.y - mouseY);
          const closestDistance = Math.abs(closestPointCandidate.y - mouseY);
          return currentDistance < closestDistance
            ? pointCandidate
            : closestPointCandidate;
        },
      );

      return {
        sliceX: nearestSlice.x,
        mouseY,
        nearestSlice,
        closestPoint,
        svgRect,
      };
    },
    [marginLeft, marginTop, slices],
  );

  const handleMouseMove = (event: MouseEvent<SVGRectElement>) => {
    const sliceData = buildSliceData(event);
    if (!isDefined(sliceData)) {
      return;
    }

    if (sliceData.sliceX === crosshairX) {
      return;
    }

    onSliceHover(sliceData);
  };

  const handleClick = useCallback(
    (event: MouseEvent<SVGRectElement>) => {
      if (!isDefined(onSliceClick)) {
        return;
      }

      const sliceData = buildSliceData(event);
      if (!isDefined(sliceData)) {
        return;
      }

      onSliceClick(sliceData);
    },
    [buildSliceData, onSliceClick],
  );

  return (
    <g>
      {isDefined(crosshairX) && (
        <animated.line
          x1={crosshairSpring.x}
          x2={crosshairSpring.x}
          y1={0}
          y2={innerHeight}
          stroke={theme.font.color.primary}
          strokeWidth={LINE_CHART_CONSTANTS.CROSSHAIR_STROKE_WIDTH}
          strokeOpacity={LINE_CHART_CONSTANTS.CROSSHAIR_STROKE_OPACITY}
          strokeDasharray={LINE_CHART_CONSTANTS.CROSSHAIR_DASH_ARRAY}
          opacity={crosshairSpring.opacity}
          pointerEvents="none"
        />
      )}

      <rect
        x={0}
        y={0}
        width={innerWidth}
        height={innerHeight}
        fill="transparent"
        style={{ cursor: isDefined(onSliceClick) ? 'pointer' : 'default' }}
        onMouseEnter={handleMouseMove}
        onMouseMove={handleMouseMove}
        onMouseLeave={(event) => onRectLeave(event.relatedTarget)}
        onClick={handleClick}
      />
    </g>
  );
};
