/* @license Enterprise */

import { isDefined } from 'twenty-shared/utils';

import { type PermissionsRowAccessSqlRequest } from 'src/engine/permissions/internal/combine/types/permissions-access-request.type';
import { renderRlsRecordFilterToSql } from 'src/engine/permissions/internal/rls/utils/render-rls-record-filter-to-sql.util';
import { resolveRlsRuleRecordFilter } from 'src/engine/permissions/internal/rls/utils/resolve-rls-rule-record-filter.util';
import { type SQLCondition } from 'src/engine/permissions/types/sql-condition.type';

export const buildRlsRulesSQLCondition = (
  request: PermissionsRowAccessSqlRequest,
): SQLCondition | null => {
  const rlsRuleRecordFilter = resolveRlsRuleRecordFilter(request);

  return isDefined(rlsRuleRecordFilter)
    ? renderRlsRecordFilterToSql({
        recordFilter: rlsRuleRecordFilter,
        tableAlias: request.tableAlias,
        objectMetadata: request.flatObjectMetadata,
        flatFieldMetadataMaps: request.metadataMaps.flatFieldMetadataMaps,
        flatObjectMetadataMaps: request.metadataMaps.flatObjectMetadataMaps,
      })
    : null;
};
