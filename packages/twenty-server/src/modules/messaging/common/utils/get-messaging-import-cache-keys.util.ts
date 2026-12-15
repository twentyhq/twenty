export const getMessagingImportCacheKeys = ({
  workspaceId,
  messageChannelId,
}: {
  workspaceId: string;
  messageChannelId: string;
}) => ({
  messageIdsToImport: `messages-to-import:${workspaceId}:${messageChannelId}`,
  totalMessagesToImport: `messages-to-import-total:${workspaceId}:${messageChannelId}`,
  importedMessages: `messages-imported:${workspaceId}:${messageChannelId}`,
  stagedSyncCursors: `messages-to-import-sync-cursors:${workspaceId}:${messageChannelId}`,
});
