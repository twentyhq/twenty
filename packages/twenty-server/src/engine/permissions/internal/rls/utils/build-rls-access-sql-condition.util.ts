/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { buildPrincipalsAccessGroupsSQLCondition } from 'src/engine/permissions/internal/access-group/utils/build-principals-access-groups-sql-condition.util';
import { type PermissionsRowAccessSqlRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { combineSQLConditionOutcomesWithAnd } from 'src/engine/permissions/internal/record-permission-repository/utils/combine-sql-condition-outcomes-with-and.util';
import { buildLimitingRolesAccessSQLCondition } from 'src/engine/permissions/internal/rls/utils/build-limiting-roles-access-sql-condition.util';
import { buildRlsRulesSQLCondition } from 'src/engine/permissions/internal/rls/utils/build-rls-rules-sql-condition.util';
import { canRlsAccessOperation } from 'src/engine/permissions/internal/rls/utils/can-rls-access-operation.util';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

export const buildRlsAccessSQLCondition = (
  request: PermissionsRowAccessSqlRequest,
): SQLCondition | boolean => {
  if (!canRlsAccessOperation(request)) {
    return false;
  }

  if (!isDefined(request.principalsAccessGroupCompactIds)) {
    return buildRlsRulesSQLCondition(request) ?? false;
  }

  // Access groups answer for the main roles only
  return combineSQLConditionOutcomesWithAnd([
    buildPrincipalsAccessGroupsSQLCondition({
      tableAlias: request.tableAlias,
      principalsAccessGroupCompactIds: request.principalsAccessGroupCompactIds,
    }),
    buildLimitingRolesAccessSQLCondition(request),
  ]);
};
