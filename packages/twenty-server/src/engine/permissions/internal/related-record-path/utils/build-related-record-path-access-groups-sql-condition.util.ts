/* @license Enterprise */

import { isNonEmptyArray } from 'twenty-shared/utils';

import { type PermissionsRowAccessSqlRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { buildPrivateRecordStateSQLCondition } from 'src/engine/permissions/internal/private-record/utils/build-private-record-state-sql-condition.util';
import { arePrivateRecordsApplicable } from 'src/engine/permissions/internal/private-record/utils/are-private-records-applicable.util';
import { combineSQLConditions } from 'src/engine/permissions/internal/record-permission-repository/utils/combine-sql-conditions.util';
import { canRelatedRecordPathExtendAccessToObject } from 'src/engine/permissions/internal/related-record-path/utils/can-related-record-path-extend-access-to-object.util';
import { buildPrincipalsAccessGroupsSQLCondition } from 'src/engine/permissions/internal/access-group/utils/build-principals-access-groups-sql-condition.util';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

export const buildRelatedRecordPathAccessGroupsSQLCondition = (
  request: PermissionsRowAccessSqlRequest,
): SQLCondition | undefined => {
  const { tableAlias, principalsRelatedRecordPathAccessGroupCompactIds } =
    request;

  if (
    !isNonEmptyArray(principalsRelatedRecordPathAccessGroupCompactIds) ||
    !canRelatedRecordPathExtendAccessToObject(request)
  ) {
    return undefined;
  }

  const relatedRecordPathAccessGroupsSQLCondition =
    buildPrincipalsAccessGroupsSQLCondition({
      tableAlias,
      principalsAccessGroupCompactIds:
        principalsRelatedRecordPathAccessGroupCompactIds,
    });

  return arePrivateRecordsApplicable(request)
    ? combineSQLConditions({
        sqlConditions: [
          relatedRecordPathAccessGroupsSQLCondition,
          buildPrivateRecordStateSQLCondition({ tableAlias, isPrivate: false }),
        ],
      })
    : relatedRecordPathAccessGroupsSQLCondition;
};
