import { isDefined } from 'twenty-shared/utils';

export const buildInboxThreadReadCursor = (
  lastActivityAt: Date | string | null,
): string | null =>
  isDefined(lastActivityAt)
    ? new Date(new Date(lastActivityAt).getTime() + 1).toISOString()
    : null;
