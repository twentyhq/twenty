import { ChartHighlightedLegendIdContext } from '@ui/components/charts/internal/contexts/ChartHighlightedLegendIdContext';
import { useContext } from 'react';
import { LEGEND_HIGHLIGHT_DIMMED_OPACITY } from '@ui/components/charts/internal/constants/LegendHighlightDimmedOpacity';
import { useAnimatedPath } from '@nivo/core';
import { animated } from '@react-spring/web';
import { isDefined } from '@ui/utilities/utils/isDefined';
import { doNotTranslate } from '@ui/utilities/internal/doNotTranslate';

type LineAnimatedAreaPathProps = {
  id: string;
  path: string;
  fillId: string;
};

export const LineAnimatedAreaPath = ({
  id,
  path,
  fillId,
}: LineAnimatedAreaPathProps) => {
  const animatedPath = useAnimatedPath(path);
  const highlightedLegendId = useContext(ChartHighlightedLegendIdContext);

  const isDimmed = isDefined(highlightedLegendId) && highlightedLegendId !== id;

  return (
    <animated.path
      d={animatedPath}
      fill={`url(#${fillId})`}
      strokeWidth={0}
      opacity={isDimmed ? LEGEND_HIGHLIGHT_DIMMED_OPACITY : 1}
      style={{
        transition: doNotTranslate('opacity 0.15s ease-in-out'),
      }}
    />
  );
};
