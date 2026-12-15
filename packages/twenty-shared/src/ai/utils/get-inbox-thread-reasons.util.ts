import { INBOX_ATTENTION_REASON_DEFINITIONS } from '@/ai/constants/inbox-attention-reason-definitions.const';
import {
  INBOX_ATTENTION_REASONS,
  type InboxAttentionReason,
} from '@/ai/constants/inbox-attention-reasons.const';
import { type InboxThreadFacts } from '@/ai/types/InboxThreadFacts';
import { isNonEmptyArray } from '@/utils/array/isNonEmptyArray';

export const getInboxThreadReasons = (
  facts: InboxThreadFacts,
): InboxAttentionReason[] => {
  const specificReasons = INBOX_ATTENTION_REASONS.filter(
    (reason) =>
      reason !== 'FOLLOWED' &&
      INBOX_ATTENTION_REASON_DEFINITIONS[reason].appliesTo(facts),
  );

  return isNonEmptyArray(specificReasons) ? specificReasons : ['FOLLOWED'];
};
