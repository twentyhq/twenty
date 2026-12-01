import { LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES } from '@/layout-customization/constants/LayoutCustomizationBarFilletSides';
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
    LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES.filter(
      (side) => !dockedEdges.includes(ADJACENT_EDGE_BY_SIDE[edge][side]),
    ).map((side) => ({ edge, side })),
  );
