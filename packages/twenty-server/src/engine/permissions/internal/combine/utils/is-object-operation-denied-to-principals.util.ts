/* @license Enterprise */

import { type PermissionsObjectAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { canAnySourceAccessOperation } from 'src/engine/permissions/internal/combine/utils/can-any-source-access-operation.util';
import { canLimitingRolesAccessOperation } from 'src/engine/permissions/internal/combine/utils/can-limiting-roles-access-operation.util';
import { canRelatedRecordPathExtendAccess } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access.util';

export const isObjectOperationDeniedToPrincipals = (
  request: PermissionsObjectAccessRequest,
): boolean =>
  !canLimitingRolesAccessOperation(request) ||
  (!canAnySourceAccessOperation(request) &&
    !canRelatedRecordPathExtendAccess(request));
