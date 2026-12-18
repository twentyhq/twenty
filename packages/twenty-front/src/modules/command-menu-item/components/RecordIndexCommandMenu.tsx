import { CommandMenuItemContainerType } from '@/command-menu-item/types/CommandMenuItemContainerType';
import { CommandMenuItemRuleFieldsLoadEffect } from '@/command-menu-item/components/CommandMenuItemRuleFieldsLoadEffect';
import { RecordIndexCommandMenuDropdown } from '@/command-menu-item/components/RecordIndexCommandMenuDropdown';
import { CommandMenuContextProvider } from '@/command-menu-item/contexts/CommandMenuContextProvider';
import { PinnedCommandMenuItemButtons } from '@/command-menu-item/display/components/PinnedCommandMenuItemButtons';
import { CommandMenuItemEditButton } from '@/command-menu-item/edit/components/CommandMenuItemEditButton';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreTargetedRecordsRuleComponentState } from '@/context-store/states/contextStoreTargetedRecordsRuleComponentState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { isDefined } from 'twenty-shared/utils';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const RecordIndexCommandMenu = () => {
  const isInSidePanel = useWorkspaceSurface().type === 'side-panel';

  const contextStoreCurrentObjectMetadataItemId = useAtomComponentStateValue(
    contextStoreCurrentObjectMetadataItemIdComponentState,
  );

  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );

  const contextStoreTargetedRecordsRule = useAtomComponentStateValue(
    contextStoreTargetedRecordsRuleComponentState,
  );

  const { objectMetadataItems } = useObjectMetadataItems();

  const isCommandMenuItemConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
  );

  if (!isDefined(contextStoreCurrentObjectMetadataItemId)) {
    return null;
  }

  const objectMetadataItem = objectMetadataItems.find(
    (item) => item.id === contextStoreCurrentObjectMetadataItemId,
  );

  const singleSelectedRecordId =
    contextStoreTargetedRecordsRule.mode === 'selection' &&
    contextStoreTargetedRecordsRule.selectedRecordIds.length === 1
      ? contextStoreTargetedRecordsRule.selectedRecordIds[0]
      : undefined;

  return (
    <>
      <CommandMenuContextProvider
        displayType="button"
        containerType={CommandMenuItemContainerType.IndexPageHeader}
        isInPreviewMode={isLayoutCustomizationModeEnabled && !isInSidePanel}
      >
        <PinnedCommandMenuItemButtons />
      </CommandMenuContextProvider>
      <CommandMenuContextProvider
        displayType="dropdownItem"
        containerType={CommandMenuItemContainerType.IndexPageDropdown}
      >
        <RecordIndexCommandMenuDropdown />
      </CommandMenuContextProvider>
      {!isInSidePanel && <CommandMenuItemEditButton />}
      {isCommandMenuItemConditionalAvailabilityEnabled &&
        isDefined(objectMetadataItem) &&
        isDefined(singleSelectedRecordId) && (
          <CommandMenuItemRuleFieldsLoadEffect
            objectMetadataItem={objectMetadataItem}
            recordId={singleSelectedRecordId}
          />
        )}
    </>
  );
};
