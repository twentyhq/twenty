import { type InboxMessageReactionSummary } from 'twenty-shared/ai';

import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatMessageReactionsFamilyState = createAtomFamilyState<
  InboxMessageReactionSummary[],
  { messageId: string }
>({
  key: 'aiChatMessageReactionsFamilyState',
  defaultValue: [],
});
