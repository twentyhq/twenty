import { type MessageDescriptor } from '@lingui/core';
import { type PermissionFlagType } from 'twenty-shared/constants';
import { type IconComponent } from 'twenty-ui/icon';

export type NativePageNavigationMenuItemConfig = {
  label: MessageDescriptor;
  Icon: IconComponent;
  path: string;
  activePathPatterns: string[];
  requiredPermissionFlag?: PermissionFlagType;
};
