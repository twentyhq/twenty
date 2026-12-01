import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemOverrides } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

const LEGACY_AVAILABILITY_KEY = 'availabilityCoreObjectName';

const dropOrphanedLegacyAvailability = (
  entry: CommandMenuItemOverrides,
): CommandMenuItemOverrides => {
  if (
    'availabilityNativePageKey' in entry ||
    !(LEGACY_AVAILABILITY_KEY in entry)
  ) {
    return entry;
  }

  const { [LEGACY_AVAILABILITY_KEY]: _legacyAvailability, ...rest } =
    entry as CommandMenuItemOverrides & Record<string, unknown>;

  return rest;
};

// TODO(@thomtrp): remove with the availabilityCoreObjectName column and its sync trigger
export const dropOrphanedAvailabilityCoreObjectNameInCommandMenuItemOverrides =
  (
    overrides: AuthoredOverrides<CommandMenuItemOverrides> | null,
  ): AuthoredOverrides<CommandMenuItemOverrides> | null =>
    isDefined(overrides)
      ? mapAuthoredOverrideEntries({
          metadataName: 'commandMenuItem',
          overrides,
          mapEntry: dropOrphanedLegacyAvailability,
        })
      : overrides;
