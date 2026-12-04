import { isDefined } from 'twenty-shared/utils';

import { type SettingsRequiredAccess } from '@/settings/types/SettingsRequiredAccess';
import { type PermissionFlagType } from '~/generated-metadata/graphql';

export const hasSettingsRequiredAccess = ({
  requiredAccess,
  permissionFlagMap,
}: {
  requiredAccess?: SettingsRequiredAccess;
  permissionFlagMap: Record<PermissionFlagType, boolean>;
}) =>
  !isDefined(requiredAccess) ||
  permissionFlagMap[requiredAccess.permissionFlag];
