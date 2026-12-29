import { msg, t } from '@lingui/core/macro';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';

export const getRequestedPermissionRemovedError =
  (): FlatEntityValidationError => ({
    code: PermissionsExceptionCode.CANNOT_REMOVE_REQUESTED_APPLICATION_PERMISSION,
    message: t`Cannot remove a permission the application requests`,
    userFriendlyMessage: msg`The app asks for this permission, so it can't be turned off.`,
  });
