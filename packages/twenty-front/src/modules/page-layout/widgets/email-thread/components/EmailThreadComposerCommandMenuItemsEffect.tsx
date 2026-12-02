import { useStore } from 'jotai';
import { useEffect } from 'react';

import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { registerWidgetCommandMenuItems } from '@/command-menu-item/utils/registerWidgetCommandMenuItems';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type EmailThreadComposerCommandMenuItemsEffectProps = {
  commandMenuItems: WidgetCommandMenuItem[];
};

export const EmailThreadComposerCommandMenuItemsEffect = ({
  commandMenuItems,
}: EmailThreadComposerCommandMenuItemsEffectProps) => {
  const store = useStore();
  const surface = useWorkspaceSurface();

  useEffect(
    () => registerWidgetCommandMenuItems({ store, surface, commandMenuItems }),
    [store, surface, commandMenuItems],
  );

  return null;
};
