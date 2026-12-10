import { type MessageDescriptor } from '@lingui/core';
import { type IconComponent } from 'twenty-ui/icon';

import { type SettingsRequiredAccess } from '@/settings/types/SettingsRequiredAccess';
import { type SettingsSectionDefinition } from '@/settings/types/SettingsSectionDefinition';

export type SettingsTabDefinition = {
  label: MessageDescriptor;
  Icon: IconComponent;
  keywords?: readonly MessageDescriptor[];
  requiredAccess?: SettingsRequiredAccess;
  sections?: Record<string, SettingsSectionDefinition>;
};
