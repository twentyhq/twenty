import { type MessageDescriptor } from '@lingui/core';
import { type SettingsPath } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';

import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';
import { type SettingsTabDefinition } from '@/settings/types/SettingsTabDefinition';

export type SettingsPageDefinition = {
  path: SettingsPath;
  label: MessageDescriptor;
  Icon: IconComponent;
  tabs?: Record<string, SettingsTabDefinition>;
  sections?: Record<string, SettingsSectionDefinition>;
};
