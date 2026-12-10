import { type CommandMenuItemManifest } from '@/application/frontComponentManifestType';
import { DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS } from '@/types/DeprecatedCommandMenuCoreObjectNameAlias';
import { isDefined } from '@/utils/validation/isDefined';

// TODO(@thomtrp): remove with availabilityCoreObjectName once published apps no longer send it
export const normalizeCommandMenuItemManifest = <
  TCommandMenuItemManifest extends Pick<
    CommandMenuItemManifest,
    'availabilityNativePageKey' | 'availabilityCoreObjectName'
  >,
>(
  commandMenuItemManifest: TCommandMenuItemManifest,
): Omit<TCommandMenuItemManifest, 'availabilityCoreObjectName'> => {
  const { availabilityCoreObjectName, ...manifestWithoutCoreObjectName } =
    commandMenuItemManifest;

  if (
    isDefined(commandMenuItemManifest.availabilityNativePageKey) ||
    availabilityCoreObjectName !==
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.coreObjectName
  ) {
    return manifestWithoutCoreObjectName;
  }

  return {
    ...manifestWithoutCoreObjectName,
    availabilityNativePageKey:
      DEPRECATED_COMMAND_MENU_CORE_OBJECT_NAME_ALIAS.nativePageKey,
  };
};
