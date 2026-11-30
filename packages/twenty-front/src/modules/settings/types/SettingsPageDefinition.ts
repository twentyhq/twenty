import { type MessageDescriptor } from '@lingui/core';
import { type PermissionFlagType } from 'twenty-shared/constants';
import { type SettingsPath } from 'twenty-shared/types';
import { type IconComponent } from 'twenty-ui/icon';

export type SettingsPageDefinition = {
  label: MessageDescriptor;
  Icon: IconComponent;
  path: SettingsPath;
  requiredPermissionFlag?: PermissionFlagType;
};
