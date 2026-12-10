import { type MessageDescriptor } from '@lingui/core';

import { type SettingsRequiredAccess } from '@/settings/types/SettingsRequiredAccess';

export type SettingsSectionDefinition = {
  label: MessageDescriptor;
  keywords?: readonly MessageDescriptor[];
  requiredAccess?: SettingsRequiredAccess;
};
