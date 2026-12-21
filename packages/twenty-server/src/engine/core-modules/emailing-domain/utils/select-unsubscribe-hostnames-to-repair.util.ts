// Rotates the starting point every hour so a few hostnames that never
// validate cannot take every repair slot of every sweep.
export const selectUnsubscribeHostnamesToRepair = <
  TItem extends { id: string },
>({
  items,
  sweepHour,
  maxRepairs,
}: {
  items: TItem[];
  sweepHour: number;
  maxRepairs: number;
}): TItem[] => {
  const sortedItems = [...items].sort((left, right) =>
    left.id.localeCompare(right.id),
  );

  if (sortedItems.length <= maxRepairs) {
    return sortedItems;
  }

  const offset = (sweepHour * maxRepairs) % sortedItems.length;

  return [...sortedItems.slice(offset), ...sortedItems.slice(0, offset)].slice(
    0,
    maxRepairs,
  );
};
