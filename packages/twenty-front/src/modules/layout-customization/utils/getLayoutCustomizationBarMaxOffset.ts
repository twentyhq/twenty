import { type LayoutCustomizationBarDimensions } from '@/layout-customization/types/LayoutCustomizationBarDimensions';

type GetLayoutCustomizationBarMaxOffsetArgs = {
  barSize: LayoutCustomizationBarDimensions;
  viewportSize: LayoutCustomizationBarDimensions;
  gutter: number;
};

export const getLayoutCustomizationBarMaxOffset = ({
  barSize,
  viewportSize,
  gutter,
}: GetLayoutCustomizationBarMaxOffsetArgs) => ({
  x: viewportSize.width - gutter * 2 - barSize.width,
  y: viewportSize.height - gutter * 2 - barSize.height,
});
