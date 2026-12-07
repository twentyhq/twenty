import { SidePanelPageComponentInstanceContext } from '@/side-panel/states/contexts/SidePanelPageComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export type NavigationMenuItemVisibilityRequest = {
  navigationMenuItemId: string;
};

export const navigationMenuItemVisibilityRequestComponentState =
  createAtomComponentState<NavigationMenuItemVisibilityRequest | null>({
    key: 'side-panel/navigation-menu-item-visibility-request',
    defaultValue: null,
    componentInstanceContext: SidePanelPageComponentInstanceContext,
  });
