export const getCalendarImportCacheKeys = ({
  workspaceId,
  calendarChannelId,
}: {
  workspaceId: string;
  calendarChannelId: string;
}) => ({
  eventIdsToImport: `calendar-events-to-import:${workspaceId}:${calendarChannelId}`,
  totalEventsToImport: `calendar-events-to-import-total:${workspaceId}:${calendarChannelId}`,
  importedEvents: `calendar-events-imported:${workspaceId}:${calendarChannelId}`,
  stagedSyncCursor: `calendar-events-to-import-sync-cursor:${workspaceId}:${calendarChannelId}`,
});
