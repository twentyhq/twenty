/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { canAllRecordsAccessOperation } from 'src/engine/permissions/internal/all-records/utils/can-all-records-access-operation.util';
import { type PermissionsAccessRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { canRlsAccessOperation } from 'src/engine/permissions/internal/rls/utils/can-rls-access-operation.util';
import { findLimitingRolesAccessRequest } from 'src/engine/permissions/internal/role/utils/find-limiting-roles-access-request.util';

export const canLimitingRolesAccessOperation = (
  request: PermissionsAccessRequest,
): boolean => {
  const limitingRolesRequest = findLimitingRolesAccessRequest(request);

  return (
    !isDefined(limitingRolesRequest) ||
    canAllRecordsAccessOperation(limitingRolesRequest) ||
    canRlsAccessOperation(limitingRolesRequest)
  );
};
