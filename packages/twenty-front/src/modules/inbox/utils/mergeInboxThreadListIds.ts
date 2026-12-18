export const mergeInboxThreadListIds = ({
  threadIdsBeforeRefresh,
  currentThreadIds,
  fetchedThreadIds,
}: {
  threadIdsBeforeRefresh: string[];
  currentThreadIds: string[];
  fetchedThreadIds: string[];
}) => {
  const previousThreadIds = new Set(threadIdsBeforeRefresh);
  const threadIdsAddedDuringRefresh = currentThreadIds.filter(
    (threadId) => !previousThreadIds.has(threadId),
  );

  return [...new Set([...threadIdsAddedDuringRefresh, ...fetchedThreadIds])];
};
