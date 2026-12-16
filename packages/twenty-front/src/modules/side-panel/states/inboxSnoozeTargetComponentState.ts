import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';
import { AgentChatInboxActionTarget } from '~/generated-metadata/graphql';

export const inboxSnoozeTargetComponentState =
  createAtomComponentState<AgentChatInboxActionTarget>({
    key: 'side-panel/inbox-snooze-target',
    defaultValue: AgentChatInboxActionTarget.PERSONAL,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
