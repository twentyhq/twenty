import { type CommandMenuItemManifest } from '@/application/frontComponentManifestType';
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
    availabilityCoreObjectName !== 'workflow'
  ) {
    return manifestWithoutCoreObjectName;
  }

  return {
    ...manifestWithoutCoreObjectName,
    availabilityNativePageKey: 'workflows',
  };
};
