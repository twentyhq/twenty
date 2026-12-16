import { useEffect } from 'react';

import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { type WidgetCommandMenuItem } from '@/command-menu-item/types/WidgetCommandMenuItem';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { sidePanelWidgetFooterCommandMenuItemsState } from '@/ui/layout/side-panel/states/sidePanelWidgetFooterCommandMenuItemsState';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

type EmailThreadComposerCommandMenuItemsEffectProps = {
  commandMenuItems: WidgetCommandMenuItem[];
  isInSidePanel: boolean;
};

export const EmailThreadComposerCommandMenuItemsEffect = ({
  commandMenuItems,
  isInSidePanel,
}: EmailThreadComposerCommandMenuItemsEffectProps) => {
  const contextStoreInstanceId = useContextStoreInstanceId();

  const setSidePanelWidgetFooterCommandMenuItems = useSetAtomState(
    sidePanelWidgetFooterCommandMenuItemsState,
  );
  const setRecordShowPageWidgetHeaderCommandMenuItems = useSetAtomFamilyState(
    recordShowPageWidgetHeaderCommandMenuItemsFamilyState,
    contextStoreInstanceId,
  );

  const setWidgetCommandMenuItems = isInSidePanel
    ? setSidePanelWidgetFooterCommandMenuItems
    : setRecordShowPageWidgetHeaderCommandMenuItems;

  useEffect(() => {
    setWidgetCommandMenuItems(commandMenuItems);

    return () => setWidgetCommandMenuItems([]);
  }, [commandMenuItems, setWidgetCommandMenuItems]);

  return <></>;
};
