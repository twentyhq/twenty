/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { canAllRecordsAccessOperation } from 'src/engine/permissions/internal/all-records/utils/can-all-records-access-operation.util';
import { type PermissionsRowAccessSqlRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { buildRlsRulesSQLCondition } from 'src/engine/permissions/internal/rls/utils/build-rls-rules-sql-condition.util';
import { findLimitingRolesAccessRequest } from 'src/engine/permissions/internal/role/utils/find-limiting-roles-access-request.util';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

export const buildLimitingRolesAccessSQLCondition = (
  request: PermissionsRowAccessSqlRequest,
): SQLCondition | boolean => {
  const limitingRolesRequest = findLimitingRolesAccessRequest(request);

  return (
    !isDefined(limitingRolesRequest) ||
    canAllRecordsAccessOperation(limitingRolesRequest) ||
    (buildRlsRulesSQLCondition(limitingRolesRequest) ?? false)
  );
};
