import { isInboxMentionUnresolved } from '@/ai/utils/is-inbox-mention-unresolved.util';

export const getInboxMentionsResolvedAt = ({
  lastMentionedAt,
  mentionsResolvedAt,
}: {
  lastMentionedAt?: string | null;
  mentionsResolvedAt?: string | null;
}): string | null => {
  if (isInboxMentionUnresolved({ lastMentionedAt, mentionsResolvedAt })) {
    return lastMentionedAt ?? null;
  }

  return mentionsResolvedAt ?? null;
};
