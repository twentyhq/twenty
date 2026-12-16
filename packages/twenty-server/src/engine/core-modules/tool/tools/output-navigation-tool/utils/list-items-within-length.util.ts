export const listItemsWithinLength = ({
  items,
  separator,
  maxLength,
}: {
  items: string[];
  separator: string;
  maxLength: number;
}): string[] => {
  const firstOverflowingIndex = items.findIndex(
    (_, index) =>
      index > 0 && items.slice(0, index + 1).join(separator).length > maxLength,
  );

  return firstOverflowingIndex === -1
    ? items
    : items.slice(0, firstOverflowingIndex);
};
