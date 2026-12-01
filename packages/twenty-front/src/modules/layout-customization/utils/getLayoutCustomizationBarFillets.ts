import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { type LayoutCustomizationBarFilletSide } from '@/layout-customization/types/LayoutCustomizationBarFilletSide';

const ADJACENT_EDGE_BY_SIDE: Record<
  LayoutCustomizationBarEdge,
  Record<LayoutCustomizationBarFilletSide, LayoutCustomizationBarEdge>
> = {
  top: { start: 'left', end: 'right' },
  bottom: { start: 'left', end: 'right' },
  left: { start: 'top', end: 'bottom' },
  right: { start: 'top', end: 'bottom' },
};

export const getLayoutCustomizationBarFillets = (
  dockedEdges: LayoutCustomizationBarEdge[],
) =>
  dockedEdges.flatMap((edge) =>
    (['start', 'end'] as const)
      .filter(
        (side) => !dockedEdges.includes(ADJACENT_EDGE_BY_SIDE[edge][side]),
      )
      .map((side) => ({ edge, side })),
  );
