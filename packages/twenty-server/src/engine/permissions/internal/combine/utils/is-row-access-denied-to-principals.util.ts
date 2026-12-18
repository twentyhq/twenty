/* @license Enterprise */

import { type PermissionsRowAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { isObjectOperationDeniedToPrincipals } from 'src/engine/permissions/internal/combine/utils/is-object-operation-denied-to-principals.util';
import { isObjectOperationDisabledToPrincipals } from 'src/engine/permissions/internal/role/utils/is-object-operation-disabled-to-principals.util';

export const isRowAccessDeniedToPrincipals = (
  request: PermissionsRowAccessRequest,
): boolean =>
  isObjectOperationDisabledToPrincipals(request) ||
  isObjectOperationDeniedToPrincipals(request);
