import { type InboxThreadSelection } from '@/ai-chat/threads/types/InboxThreadSelection';
import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const inboxThreadSelectionComponentState =
  createAtomComponentState<InboxThreadSelection>({
    key: 'side-panel/inbox-thread-selection',
    defaultValue: { threadIds: [] },
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
