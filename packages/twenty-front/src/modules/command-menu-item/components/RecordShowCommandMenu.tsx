import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { WidgetCommandMenuItemButtons } from '@/command-menu-item/components/WidgetCommandMenuItemButtons';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { recordShowPageWidgetHeaderCommandMenuItemsFamilyState } from '@/command-menu-item/states/recordShowPageWidgetHeaderCommandMenuItemsFamilyState';
import { PinnedCommandMenuItemButtons } from '@/command-menu-item/display/components/PinnedCommandMenuItemButtons';
import { CommandMenuItemEditButton } from '@/command-menu-item/edit/components/CommandMenuItemEditButton';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isDefined } from 'twenty-shared/utils';

export const RecordShowCommandMenu = () => {
  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const contextStoreCurrentNativePageKey = useAtomComponentStateValue(
    contextStoreCurrentNativePageKeyComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );

  const hasSelectedRecord =
    contextStoreTargetedRecordsRule.mode === 'selection' &&
    contextStoreTargetedRecordsRule.selectedRecordIds.length === 1;

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const contextStoreInstanceId = useContextStoreInstanceId();

  const recordShowPageWidgetHeaderCommandMenuItems = useAtomFamilyStateValue(
    recordShowPageWidgetHeaderCommandMenuItemsFamilyState,
    contextStoreInstanceId,
  );

  const widgetCommandMenuItems = isLayoutCustomizationModeEnabled
    ? []
    : recordShowPageWidgetHeaderCommandMenuItems;

  const replacedEngineComponentKey = widgetCommandMenuItems.find(
    (commandMenuItem) => commandMenuItem.isPinned !== false,
  )?.replacedEngineComponentKey;

  return (
    <>
      {hasSelectedRecord &&
        (isDefined(contextStoreCurrentObjectMetadataItemId) ||
          isDefined(contextStoreCurrentNativePageKey)) && (
          <>
            <CommandMenuContextProvider
              displayType="button"
              containerType={CommandMenuItemContainerType.ShowPageHeader}
              isInPreviewMode={isLayoutCustomizationModeEnabled}
            >
              <PinnedCommandMenuItemButtons
                hiddenEngineComponentKey={replacedEngineComponentKey}
              />
            </CommandMenuContextProvider>
            <WidgetCommandMenuItemButtons
              commandMenuItems={widgetCommandMenuItems}
            />
            <CommandMenuItemEditButton />
          </>
        )}
    </>
  );
};
