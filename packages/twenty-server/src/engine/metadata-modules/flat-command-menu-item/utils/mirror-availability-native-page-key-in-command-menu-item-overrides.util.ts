import { isDefined } from 'twenty-shared/utils';

import { type CommandMenuItemOverrides } from 'src/engine/metadata-modules/command-menu-item/entities/command-menu-item.entity';
import { type AuthoredOverrides } from 'src/engine/metadata-modules/overrides/types/authored-overrides.type';
import { mapAuthoredOverrideEntries } from 'src/engine/metadata-modules/overrides/utils/map-authored-override-entries.util';

const mirrorOverrideEntry = (
  entry: CommandMenuItemOverrides,
): CommandMenuItemOverrides => {
  const {
    availabilityNativePageKey: _availabilityNativePageKey,
    ...entryWithoutNativePageKey
  } = entry;

  if (!('availabilityCoreObjectName' in entry)) {
    return entryWithoutNativePageKey;
  }

  return {
    ...entryWithoutNativePageKey,
    availabilityNativePageKey:
      entry.availabilityCoreObjectName === 'workflow' ? 'workflows' : null,
  };
};

// TODO(@thomtrp): remove once the runtime reads availabilityNativePageKey (#31915)
export const mirrorAvailabilityNativePageKeyInCommandMenuItemOverrides = (
  overrides: AuthoredOverrides<CommandMenuItemOverrides> | null,
): AuthoredOverrides<CommandMenuItemOverrides> | null =>
  isDefined(overrides)
    ? mapAuthoredOverrideEntries({
        metadataName: 'commandMenuItem',
        overrides,
        mapEntry: mirrorOverrideEntry,
      })
    : overrides;
