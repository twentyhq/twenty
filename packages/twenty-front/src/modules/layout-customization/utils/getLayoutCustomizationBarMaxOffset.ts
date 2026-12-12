import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';

type GetLayoutCustomizationBarMaxOffsetParams = {
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
};

export const getLayoutCustomizationBarMaxOffset = ({
  barSize,
  viewportSize,
  gutter,
}: GetLayoutCustomizationBarMaxOffsetParams) => ({
  x: Math.max(viewportSize.width - gutter * 2 - barSize.width, 0),
  y: Math.max(viewportSize.height - gutter * 2 - barSize.height, 0),
});
