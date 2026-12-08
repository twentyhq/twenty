import { isUndefined } from '@sniptt/guards';
import { DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item-maps.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

type CachedFlatCommandMenuItem = Omit<
  FlatCommandMenuItem,
  'availabilityNativePageKey' | 'availabilityCoreObjectName'
> & {
  availabilityNativePageKey?: FlatCommandMenuItem['availabilityNativePageKey'];
  availabilityCoreObjectName?: string | null;
};

const fillAvailabilityNativePageKey = ({
  availabilityNativePageKey,
  availabilityCoreObjectName,
  ...flatCommandMenuItem
}: CachedFlatCommandMenuItem): FlatCommandMenuItem => {
  if (!isUndefined(availabilityNativePageKey)) {
    return { ...flatCommandMenuItem, availabilityNativePageKey };
  }

  return {
    ...flatCommandMenuItem,
    availabilityNativePageKey:
      availabilityCoreObjectName ===
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.coreObjectName
        ? DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.nativePageKey
        : null,
  };
};

// TODO(@thomtrp): remove with the availabilityCoreObjectName column; flat caches written before 2.72 only carry the legacy key
export const fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItemMaps = (
  flatCommandMenuItemMaps: FlatCommandMenuItemMaps,
): FlatCommandMenuItemMaps => ({
  ...flatCommandMenuItemMaps,
  byUniversalIdentifier: Object.fromEntries(
    Object.entries(flatCommandMenuItemMaps.byUniversalIdentifier).map(
      ([universalIdentifier, flatCommandMenuItem]) => [
        universalIdentifier,
        isDefined(flatCommandMenuItem)
          ? fillAvailabilityNativePageKey(flatCommandMenuItem)
          : flatCommandMenuItem,
      ],
    ),
  ),
});
