import { msg } from '@lingui/core/macro';
import { SettingsPath } from 'twenty-shared/types';
import { IconHierarchy } from 'twenty-ui/icon';

import { type SettingsPageDefinition } from '@/settings/types/SettingsPageDefinition';

export const SETTINGS_DATA_MODEL_PAGE = {
  path: SettingsPath.Objects,
  label: msg`Data model`,
  Icon: IconHierarchy,
} as const satisfies SettingsPageDefinition;
