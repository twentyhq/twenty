/* @license Enterprise */

import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { CREATED_BY_WORKSPACE_MEMBER_ID_COLUMN_NAME } from 'src/engine/permissions/internal/record-permission-repository/constants/created-by-workspace-member-id-column-name.constant';
import { type RecordPermissionQuery } from 'src/engine/permissions/internal/record-permission-repository/types/record-permission-query.type';
import { buildRecordShareTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-record-share-table-expression.util';
import { buildWorkspaceTableExpression } from 'src/engine/permissions/internal/record-permission-repository/utils/build-workspace-table-expression.util';
import { IS_PRIVATE_COLUMN_NAME } from 'src/engine/permissions/private-record/constants/is-private-column-name.constant';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

export const buildInsertOwnerRecordSharesOfPrivateRecordsQuery = ({
  workspaceId,
  flatObjectMetadatas,
  creatorWorkspaceMemberId,
  granteeWorkspaceMemberId,
}: {
  workspaceId: string;
  flatObjectMetadatas: FlatObjectMetadata[];
  creatorWorkspaceMemberId: string;
  granteeWorkspaceMemberId: string;
}): RecordPermissionQuery => {
  const privateRecordSelects = flatObjectMetadatas.map(
    (flatObjectMetadata, index) =>
      `SELECT CAST(:objectMetadataId${index} AS uuid) AS "objectMetadataId", "id" AS "recordId" FROM ${buildWorkspaceTableExpression({ workspaceId, tableName: computeObjectTargetTable(flatObjectMetadata) })} WHERE ${escapeIdentifier(IS_PRIVATE_COLUMN_NAME)} AND ${escapeIdentifier(CREATED_BY_WORKSPACE_MEMBER_ID_COLUMN_NAME)} = :creatorWorkspaceMemberId`,
  );

  return {
    sql: `INSERT INTO ${buildRecordShareTableExpression({ workspaceId })}
       ("objectMetadataId", "recordId", "principalId", "principalType", "accessLevel", "rowCause", "sourceId")
     SELECT private_record."objectMetadataId", private_record."recordId", :granteeWorkspaceMemberId, 'WORKSPACE_MEMBER', 'FULL', 'OWNER', private_record."recordId"
     FROM (${privateRecordSelects.join(' UNION ALL ')}) AS private_record
     ON CONFLICT DO NOTHING`,
    parameters: {
      creatorWorkspaceMemberId,
      granteeWorkspaceMemberId,
      ...Object.fromEntries(
        flatObjectMetadatas.map(({ id }, index) => [
          `objectMetadataId${index}`,
          id,
        ]),
      ),
    },
  };
};
