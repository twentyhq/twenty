import { isDefined } from '@/utils/validation/isDefined';

export const getAgentChatUnreadLastReadAt = ({
  lastReadAt,
  threadLastActivityAt,
}: {
  lastReadAt: Date | string | null | undefined;
  threadLastActivityAt: Date | string | null | undefined;
}): string | null => {
  if (!isDefined(lastReadAt)) {
    return null;
  }

  const justBeforeLastActivity = isDefined(threadLastActivityAt)
    ? new Date(threadLastActivityAt).getTime() - 1
    : Infinity;

  return new Date(
    Math.min(new Date(lastReadAt).getTime(), justBeforeLastActivity),
  ).toISOString();
};
