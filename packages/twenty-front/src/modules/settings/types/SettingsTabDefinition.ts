import { type SettingsTabSectionDefinition } from '@/settings/types/SettingsTabSectionDefinition';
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
  sections?: SettingsTabSectionDefinition[];
  settingsPermission?: PermissionFlagType;
  requiredFeatureFlag?: FeatureFlagKey;
};
