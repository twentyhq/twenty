export const canDisplaySplitView = ({
  isMobile,
  isLayoutCustomizationModeEnabled,
}: {
  isMobile: boolean;
  isLayoutCustomizationModeEnabled: boolean;
}) => !isMobile && !isLayoutCustomizationModeEnabled;
