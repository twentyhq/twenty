import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export type ViewSettingsPage = {
  viewId: string;
  recordIndexId: string;
  contextStoreInstanceId: string;
  // The panel sits outside the panes, so it cannot navigate the one the view is open in
  changeView: (viewId: string) => void;
};

export const viewSettingsPageComponentState =
  createAtomComponentState<ViewSettingsPage | null>({
    key: 'side-panel/view-settings-page',
    defaultValue: null,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
