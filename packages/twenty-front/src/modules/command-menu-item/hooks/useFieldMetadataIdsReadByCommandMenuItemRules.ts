import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { getFieldsReadByCommandMenuItemRules } from '@/command-menu-item/utils/getFieldsReadByCommandMenuItemRules';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useFieldMetadataIdsReadByCommandMenuItemRules = (
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'id' | 'fields'>,
): string[] => {
  const commandMenuItems = useAtomStateValue(commandMenuItemsSelector);
  const isCommandMenuItemConditionalAvailabilityEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_COMMAND_MENU_ITEM_CONDITIONAL_AVAILABILITY_ENABLED,
  );

  if (!isCommandMenuItemConditionalAvailabilityEnabled) {
    return [];
  }

  return getFieldsReadByCommandMenuItemRules({
    commandMenuItems,
    objectMetadataItem,
  }).map(({ id }) => id);
};
