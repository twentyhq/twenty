import { isDefined } from 'twenty-shared/utils';

export const mergeInboxThreadViewCounts = ({
  previousInboxThreadViewCounts,
  countedViewIds,
  fetchedCounts,
}: {
  previousInboxThreadViewCounts: Record<string, number>;
  countedViewIds: string[];
  fetchedCounts: (number | undefined)[];
}): Record<string, number> => {
  const inboxThreadViewCounts = { ...previousInboxThreadViewCounts };

  for (const [index, viewId] of countedViewIds.entries()) {
    const fetchedCount = fetchedCounts[index];

    if (isDefined(fetchedCount)) {
      inboxThreadViewCounts[viewId] = fetchedCount;
    }
  }

  return inboxThreadViewCounts;
};
