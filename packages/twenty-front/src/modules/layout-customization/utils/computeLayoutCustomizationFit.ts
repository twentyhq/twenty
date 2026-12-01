type ComputeLayoutCustomizationFitArgs = {
  viewportWidth: number;
  viewportHeight: number;
  padding: number;
};

export const computeLayoutCustomizationFit = ({
  viewportWidth,
  viewportHeight,
  padding,
}: ComputeLayoutCustomizationFitArgs) => {
  const availableWidth = viewportWidth - padding * 2;
  const availableHeight = viewportHeight - padding * 2;

  const scale = Math.min(
    availableWidth / viewportWidth,
    availableHeight / viewportHeight,
  );

  return {
    scale,
    width: availableWidth / scale,
    height: availableHeight / scale,
  };
};
