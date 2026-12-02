type GetLayoutCustomizationBarHomeOffsetParams = {
  maxOffset: { x: number };
};

export const getLayoutCustomizationBarHomeOffset = ({
  maxOffset,
}: GetLayoutCustomizationBarHomeOffsetParams) => ({
  x: Math.round(maxOffset.x / 2),
  y: 0,
});
