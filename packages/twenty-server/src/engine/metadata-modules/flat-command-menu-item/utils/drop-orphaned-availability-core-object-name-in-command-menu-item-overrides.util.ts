import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemOverrides } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

type CommandMenuItemOverridesWithLegacyAvailability =
  CommandMenuItemOverrides & {
    availabilityCoreObjectName?: string | null;
  };

const dropOrphanedLegacyAvailability = (
  entry: CommandMenuItemOverridesWithLegacyAvailability,
): CommandMenuItemOverridesWithLegacyAvailability => {
  if (
    'availabilityNativePageKey' in entry ||
    !('availabilityCoreObjectName' in entry)
  ) {
    return entry;
  }

  const { availabilityCoreObjectName: _availabilityCoreObjectName, ...rest } =
    entry;

  return rest;
};

// TODO(@thomtrp): remove with the availabilityCoreObjectName column and its sync trigger
export const dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides =
  (
    overrides: AuthoredOverrides<CommandMenuItemOverridesWithLegacyAvailability> | null,
  ): AuthoredOverrides<CommandMenuItemOverrides> | null =>
    isDefined(overrides)
      ? mapAuthoredOverrideEntries({
          metadataName: 'commandMenuItem',
          overrides,
          mapEntry: dropOrphanedLegacyAvailability,
        })
      : overrides;
