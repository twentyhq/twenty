import { isDefined } from 'twenty-shared/utils';

// Saved as ended when already due, since its queued end may have run before the write
export const computeInboxThreadArchivedAt = ({
  snoozedUntil,
  writtenAt,
}: {
  snoozedUntil: Date | null;
  writtenAt: Date;
}): Date | null =>
  isDefined(snoozedUntil) && snoozedUntil.getTime() <= writtenAt.getTime()
    ? null
    : writtenAt;
