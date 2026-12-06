import {
  autoUpdate,
  flip,
  offset,
  shift,
  useFloating,
  type VirtualElement,
} from '@floating-ui/react-dom';
import { animated, useSpring } from '@react-spring/web';
import { createPortal } from 'react-dom';

import {
  ChartTooltip,
  type ChartTooltipItem,
} from '@ui/components/charts/internal/components/ChartTooltip';
import { GRAPH_TOOLTIP_BOUNDARY_PADDING_PX } from '@ui/components/charts/internal/constants/GraphTooltipBoundaryPaddingPx';
import { useTheme } from '@ui/theme';
import { isDefined } from '@ui/utilities/utils/isDefined';

type ChartFloatingTooltipProps = {
  reference: VirtualElement | null;
  boundary: HTMLElement | null;
  tooltipOffsetFromAnchorInPx: number;
  items: ChartTooltipItem[];
  indexLabel?: string;
  highlightedKey?: string;
  onClick?: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  disablePointerEvents?: boolean;
};

export const ChartFloatingTooltip = ({
  reference,
  boundary,
  tooltipOffsetFromAnchorInPx,
  items,
  indexLabel,
  highlightedKey,
  onClick,
  onMouseEnter,
  onMouseLeave,
  disablePointerEvents = false,
}: ChartFloatingTooltipProps) => {
  const theme = useTheme();

  const { refs, x, y, isPositioned } = useFloating({
    elements: { reference },
    placement: 'left',
    strategy: 'fixed',
    middleware: [
      offset(tooltipOffsetFromAnchorInPx),
      flip({
        fallbackPlacements: ['right', 'top', 'bottom'],
        boundary: boundary ?? undefined,
      }),
      shift({
        boundary: boundary ?? undefined,
        padding: GRAPH_TOOLTIP_BOUNDARY_PADDING_PX,
      }),
    ],
    whileElementsMounted: autoUpdate,
  });

  const shouldShow = isDefined(reference) && items.length > 0;
  const isVisible = shouldShow && isPositioned;
  const transform = `translate(${x}px, ${y}px)`;

  const springStyles = useSpring({
    from: { transform, opacity: 0 },
    to: { transform, opacity: isVisible ? 1 : 0 },
    config: { tension: 300, friction: 30 },
    immediate: !isPositioned || !shouldShow,
    reset: !shouldShow,
  });

  if (!isDefined(boundary)) {
    return null;
  }

  return createPortal(
    <animated.div
      ref={refs.setFloating}
      style={{
        ...springStyles,
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: theme.lastLayerZIndex,
        pointerEvents: disablePointerEvents || !isVisible ? 'none' : 'auto',
      }}
      role={items.length > 0 ? 'tooltip' : undefined}
      aria-live="polite"
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {items.length > 0 && (
        <ChartTooltip
          items={items}
          indexLabel={indexLabel}
          highlightedKey={highlightedKey}
          onClick={onClick}
        />
      )}
    </animated.div>,
    boundary,
  );
};
