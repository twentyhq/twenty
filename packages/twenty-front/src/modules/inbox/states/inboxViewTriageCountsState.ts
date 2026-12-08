import { type InboxTriageCounts } from '@/inbox/types/InboxTriageCounts';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxViewTriageCountsState = createAtomState<InboxTriageCounts>({
  key: 'inboxViewTriageCountsState',
  defaultValue: {
    openCount: 0,
    needsInputCount: 0,
    mentionedCount: 0,
    assignedToMeCount: 0,
    assignedCount: 0,
    unassignedCount: 0,
  },
});
