import { type getDefaultStore } from 'jotai';

import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { sidePanelWidgetFooterCommandMenuItemsState } from '@/ui/layout/side-panel/states/sidePanelWidgetFooterCommandMenuItemsState';

export const registerWidgetCommandMenuItems = ({
  store,
  surface,
  commandMenuItems,
}: {
  store: ReturnType<typeof getDefaultStore>;
  surface: Pick<WorkspaceSurfaceContextValue, 'type' | 'instanceId'>;
  commandMenuItems: WidgetCommandMenuItem[];
}) => {
  const commands =
    surface.type === 'side-panel'
      ? sidePanelWidgetFooterCommandMenuItemsState.atom
      : recordShowPageWidgetHeaderCommandMenuItemsFamilyState.atomFamily(
          surface.instanceId,
        );

  store.set(commands, commandMenuItems);

  return () => {
    if (store.get(commands) === commandMenuItems) {
      store.set(commands, []);
    }
  };
};
