import { LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES } from '@/layout-customization/constants/LayoutCustomizationBarFilletSides';
import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';
import { type LayoutCustomizationBarFilletSide } from '@/layout-customization/types/LayoutCustomizationBarFilletSide';

const isHorizontalEdge = (edge: LayoutCustomizationBarEdge) =>
  edge === 'top' || edge === 'bottom';

const getAdjacentEdge = (
  edge: LayoutCustomizationBarEdge,
  side: LayoutCustomizationBarFilletSide,
): LayoutCustomizationBarEdge =>
  isHorizontalEdge(edge)
    ? side === 'start'
      ? 'left'
      : 'right'
    : side === 'start'
      ? 'top'
      : 'bottom';

const getFilletStyle = (
  edge: LayoutCustomizationBarEdge,
  side: LayoutCustomizationBarFilletSide,
) => {
  const alongEdge = side === 'start' ? '0' : '100%';
  const awayFromGutter = edge === 'top' || edge === 'left' ? '100%' : '0';

  return {
    [edge]: '0',
    [getAdjacentEdge(edge, side)]:
      'calc(-1 * var(--layout-customization-fillet))',
    '--layout-customization-fillet-center': isHorizontalEdge(edge)
      ? `${alongEdge} ${awayFromGutter}`
      : `${awayFromGutter} ${alongEdge}`,
  };
};

export const getLayoutCustomizationBarFillets = (
  dockedEdges: LayoutCustomizationBarEdge[],
) =>
  dockedEdges.flatMap((edge) =>
    LAYOUT_CUSTOMIZATION_BAR_FILLET_SIDES.filter(
      (side) => !dockedEdges.includes(getAdjacentEdge(edge, side)),
    ).map((side) => ({
      key: `${edge}-${side}`,
      style: getFilletStyle(edge, side),
    })),
  );
