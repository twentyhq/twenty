import { type MessageDescriptor } from '@lingui/core';
import { msg } from '@lingui/core/macro';
import { type RecordsPermissionAction } from 'twenty-shared/application';
import {
  type IconComponent,
  IconEye,
  IconPencil,
  IconTrash,
  IconTrashX,
} from 'twenty-ui/icon';

type SettingsRoleObjectPermissionIconConfig = {
  Icon: IconComponent;
  label: MessageDescriptor;
};

export type SettingsRoleObjectPermissionKey = Exclude<
  RecordsPermissionAction,
  'canCreateAllRecords'
>;

export const SETTINGS_ROLE_OBJECT_PERMISSION_ICON_CONFIG: Record<
  SettingsRoleObjectPermissionKey,
  SettingsRoleObjectPermissionIconConfig
> = {
  canReadAllRecords: {
    Icon: IconEye,
    label: msg`See`,
  },
  canUpdateAllRecords: {
    Icon: IconPencil,
    label: msg`Edit`,
  },
  canSoftDeleteAllRecords: {
    Icon: IconTrash,
    label: msg`Delete`,
  },
  canDestroyAllRecords: {
    Icon: IconTrashX,
    label: msg`Destroy`,
  },
};
