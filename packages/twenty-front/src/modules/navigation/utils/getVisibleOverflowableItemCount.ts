export const getVisibleOverflowableItemCount = ({
  availableWidth,
  itemWidth,
  gap,
  overflowableItemCount,
  fixedItemCount,
}: {
  availableWidth: number;
  itemWidth: number;
  gap: number;
  overflowableItemCount: number;
  fixedItemCount: number;
}) => {
  const slotCount = Math.floor((availableWidth + gap) / (itemWidth + gap));

  if (fixedItemCount + overflowableItemCount <= slotCount) {
    return overflowableItemCount;
  }

  const moreButtonCount = 1;

  return Math.max(0, slotCount - fixedItemCount - moreButtonCount);
};
