import { useEffect } from 'react';

import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { sidePanelWidgetFooterCommandMenuItemsState } from '@/ui/layout/side-panel/states/sidePanelWidgetFooterCommandMenuItemsState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useSetAtom } from 'jotai';

type EmailThreadComposerCommandMenuItemsEffectProps = {
  commandMenuItems: WidgetCommandMenuItem[];
};

export const EmailThreadComposerCommandMenuItemsEffect = ({
  commandMenuItems,
}: EmailThreadComposerCommandMenuItemsEffectProps) => {
  const surface = useWorkspaceSurface();
  const setWidgetCommandMenuItems = useSetAtom(
    surface.type === 'side-panel'
      ? sidePanelWidgetFooterCommandMenuItemsState.atom
      : recordShowPageWidgetHeaderCommandMenuItemsFamilyState.atomFamily(
          surface.instanceId,
        ),
  );

  useEffect(() => {
    setWidgetCommandMenuItems(commandMenuItems);

    return () => setWidgetCommandMenuItems([]);
  }, [commandMenuItems, setWidgetCommandMenuItems]);

  return null;
};
