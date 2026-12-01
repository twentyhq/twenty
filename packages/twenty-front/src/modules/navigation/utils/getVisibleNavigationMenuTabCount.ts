export const getVisibleNavigationMenuTabCount = ({
  availableWidth,
  itemWidth,
  gap,
  navigationMenuTabCount,
  fixedItemCount,
}: {
  availableWidth: number;
  itemWidth: number;
  gap: number;
  navigationMenuTabCount: number;
  fixedItemCount: number;
}) => {
  const slotCount = Math.floor((availableWidth + gap) / (itemWidth + gap));

  if (fixedItemCount + navigationMenuTabCount <= slotCount) {
    return navigationMenuTabCount;
  }

  const moreButtonCount = 1;

  return Math.max(0, slotCount - fixedItemCount - moreButtonCount);
};
