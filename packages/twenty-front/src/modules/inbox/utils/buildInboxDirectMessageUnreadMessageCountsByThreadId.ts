export const buildInboxDirectMessageUnreadMessageCountsByThreadId = (
  unreadCounts: { threadId: string; unreadMessageCount: number }[],
): Record<string, number> =>
  Object.fromEntries(
    unreadCounts.map(({ threadId, unreadMessageCount }) => [
      threadId,
      unreadMessageCount,
    ]),
  );
