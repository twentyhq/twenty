import { LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES } from '@/layout-customization/constants/LayoutCustomizationBarFilletSides';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { type LayoutCustomizationBarFilletSide } from '@/layout-customization/types/LayoutCustomizationBarFilletSide';

type FilletPosition = {
  edge: LayoutCustomizationBarEdge;
  side: LayoutCustomizationBarFilletSide;
};

const ADJACENT_EDGES: Record<
  LayoutCustomizationBarEdge,
  Record<LayoutCustomizationBarFilletSide, LayoutCustomizationBarEdge>
> = {
  top: { start: 'left', end: 'right' },
  bottom: { start: 'left', end: 'right' },
  left: { start: 'top', end: 'bottom' },
  right: { start: 'top', end: 'bottom' },
};

const getFilletStyle = ({ edge, side }: FilletPosition) => {
  const alongEdge = side === 'start' ? '0' : '100%';
  const awayFromGutter = edge === 'top' || edge === 'left' ? '100%' : '0';
  const isHorizontalEdge = edge === 'top' || edge === 'bottom';

  return {
    [edge]: '0',
    [ADJACENT_EDGES[edge][side]]:
      'calc(-1 * var(--layout-customization-fillet))',
    '--layout-customization-fillet-center': isHorizontalEdge
      ? `${alongEdge} ${awayFromGutter}`
      : `${awayFromGutter} ${alongEdge}`,
  };
};

export const getLayoutCustomizationBarFillets = (
  dockedEdges: LayoutCustomizationBarEdge[],
) =>
  dockedEdges.flatMap((edge) =>
    LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES.filter(
      (side) => !dockedEdges.includes(ADJACENT_EDGES[edge][side]),
    ).map((side) => ({
      key: `${edge}-${side}`,
      style: getFilletStyle({ edge, side }),
    })),
  );
