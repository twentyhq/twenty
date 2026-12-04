import { isUndefined } from '@sniptt/guards';
import { DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS } from 'twenty-shared/types';

import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';

type CachedFlatCommandMenuItem = Omit<
  FlatCommandMenuItem,
  'availabilityNativePageKey' | 'availabilityCoreObjectName'
> & {
  availabilityNativePageKey?: FlatCommandMenuItem['availabilityNativePageKey'];
  availabilityCoreObjectName?: string | null;
};

// TODO(@thomtrp): remove with the availabilityCoreObjectName column; flat caches written by 2.67 servers only carry the legacy key
export const fillAvailabilityNativePageKeyOfCachedFlatCommandMenuItem = ({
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
