import { type SettingsTabObject } from '@/settings/types/SettingsTabObject';
import { type MessageDescriptor } from '@lingui/core';
import { type IconComponent } from 'twenty-ui/icon';
import {
  type FeatureFlagKey,
  type PermissionFlagType,
} from '~/generated-metadata/graphql';

export type SettingsTabDefinition = {
  id: string;
  title: MessageDescriptor;
  Icon: IconComponent;
  pill?: MessageDescriptor;
  isHiddenForObject?: (objectMetadataItem: SettingsTabObject) => boolean;
  settingsPermission?: PermissionFlagType;
  requiredFeatureFlag?: FeatureFlagKey;
};
