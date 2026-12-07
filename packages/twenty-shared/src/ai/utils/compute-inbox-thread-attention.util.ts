import { type InboxAttentionPreferences } from '@/ai/types/InboxAttentionPreferences';
import { type InboxThreadAttention } from '@/ai/types/InboxThreadAttention';
import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { type InboxThreadNeed } from '@/ai/types/InboxThreadNeed';
import { getEffectiveInboxPreferences } from '@/ai/utils/get-effective-inbox-preferences.util';
import { getInboxThreadReasons } from '@/ai/utils/get-inbox-thread-reasons.util';
import { getLoudestInboxAttentionLevel } from '@/ai/utils/get-loudest-inbox-attention-level.util';
import { isInboxThreadInInbox } from '@/ai/utils/is-inbox-thread-in-inbox.util';
import { isInboxThreadInputNeeded } from '@/ai/utils/is-inbox-thread-input-needed.util';
import { isInboxThreadUnread } from '@/ai/utils/is-inbox-thread-unread.util';

const getInboxThreadNeed = ({
  isInputNeeded,
  isUnread,
}: {
  isInputNeeded: boolean;
  isUnread: boolean;
}): InboxThreadNeed => {
  if (isInputNeeded) {
    return 'INPUT';
  }

  return isUnread ? 'READ' : 'NONE';
};

export const computeInboxThreadAttention = ({
  facts,
  preferences,
}: {
  facts: InboxThreadFacts;
  preferences: InboxAttentionPreferences;
}): InboxThreadAttention => {
  if (!isInboxThreadInInbox(facts)) {
    return { level: 'NONE', reasons: [], need: 'NONE' };
  }

  const isUnread = isInboxThreadUnread(facts);
  const isInputNeeded = isInboxThreadInputNeeded(facts);
  const reasons = isUnread ? getInboxThreadReasons(facts) : [];
  const effectivePreferences = getEffectiveInboxPreferences({
    preferences,
    channelId: facts.channelId,
  });

  return {
    level: getLoudestInboxAttentionLevel([
      ...reasons.map((reason) => effectivePreferences[reason].badge),
      isInputNeeded ? effectivePreferences.ASSIGNED_INPUT.badge : 'NONE',
    ]),
    reasons,
    need: getInboxThreadNeed({ isInputNeeded, isUnread }),
  };
};
