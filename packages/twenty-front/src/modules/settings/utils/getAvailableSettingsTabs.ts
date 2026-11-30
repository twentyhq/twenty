import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';
import { type SettingsTabObject } from '@/settings/types/SettingsTabObject';
import { isSettingsRouteAccessible } from '@/settings/utils/isSettingsRouteAccessible';
import { isDefined } from 'twenty-shared/utils';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

export const getAvailableSettingsTabs = <
  TTabDefinition extends Pick<
    SettingsTabDefinition,
    'settingsPermission' | 'requiredFeatureFlag' | 'isHiddenForObject'
  >,
>({
  tabs,
  permissionFlagMap,
  featureFlagsMap,
  objectMetadataItem,
}: {
  tabs: readonly TTabDefinition[];
  permissionFlagMap: Record<PermissionFlagType, boolean>;
  featureFlagsMap: Record<string, boolean>;
  objectMetadataItem?: SettingsTabObject;
}) =>
  tabs.filter(
    ({ settingsPermission, requiredFeatureFlag, isHiddenForObject }) =>
      isSettingsRouteAccessible({
        hasPermission:
          !isDefined(settingsPermission) ||
          permissionFlagMap[settingsPermission],
        requiredFeatureFlag,
        isRequiredFeatureFlagEnabled:
          isDefined(requiredFeatureFlag) &&
          featureFlagsMap[requiredFeatureFlag],
      }) &&
      !(
        isDefined(objectMetadataItem) &&
        isHiddenForObject?.(objectMetadataItem) === true
      ),
  );
