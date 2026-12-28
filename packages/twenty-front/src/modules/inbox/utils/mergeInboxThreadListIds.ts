export const mergeInboxThreadListIds = ({
  threadIdsBeforeRequest,
  currentThreadIds,
  pageThreadIds,
}: {
  threadIdsBeforeRequest: string[];
  currentThreadIds: string[];
  pageThreadIds: string[];
}): string[] => {
  const keptThreadIds = currentThreadIds.filter(
    (threadId) => !threadIdsBeforeRequest.includes(threadId),
  );

  return [
    ...keptThreadIds,
    ...pageThreadIds.filter((threadId) => !keptThreadIds.includes(threadId)),
  ];
};
