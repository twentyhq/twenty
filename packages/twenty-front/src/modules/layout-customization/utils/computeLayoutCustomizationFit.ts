type ComputeLayoutCustomizationFitArgs = {
  viewportWidth: number;
  viewportHeight: number;
  padding: number;
};

export const computeLayoutCustomizationFit = ({
  viewportWidth,
  viewportHeight,
  padding,
}: ComputeLayoutCustomizationFitArgs) => ({
  scaleX: (viewportWidth - padding * 2) / viewportWidth,
  scaleY: (viewportHeight - padding * 2) / viewportHeight,
});
