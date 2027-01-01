import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const sharedInboxChannelIdComponentState = createAtomComponentState<
  string | null
>({
  key: 'side-panel/shared-inbox-channel-id',
  defaultValue: null,
  componentInstanceContext: SidePanelPageComponentInstanceContext,
});
