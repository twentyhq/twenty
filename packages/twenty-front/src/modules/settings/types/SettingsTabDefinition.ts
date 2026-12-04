import { type MessageDescriptor } from '@lingui/core';
import { type IconComponent } from 'twenty-ui/icon';

import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';

export type SettingsTabDefinition = {
  label: MessageDescriptor;
  Icon: IconComponent;
  sections?: Record<string, SettingsSectionDefinition>;
};
