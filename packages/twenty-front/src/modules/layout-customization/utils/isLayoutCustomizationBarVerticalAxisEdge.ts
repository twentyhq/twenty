import { type LayoutCustomizationBarEdge } from '@/layout-customization/types/LayoutCustomizationBarEdge';

export const isLayoutCustomizationBarVerticalAxisEdge = (
  edge: LayoutCustomizationBarEdge,
) => edge === 'top' || edge === 'bottom';
