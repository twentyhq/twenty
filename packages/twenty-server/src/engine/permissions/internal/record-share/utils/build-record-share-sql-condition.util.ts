/* @license Enterprise */

import { randomBytes } from 'node:crypto';

import { type RecordShareAccessLevel } from 'twenty-shared/types';
import { type ObjectLiteral } from 'typeorm';

import { buildPostgresSafeAlias } from 'src/engine/workspace-query-executor/utils/build-postgres-safe-alias.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

export const buildRecordShareSQLCondition = ({
  tableAlias,
  recordShareTableExpression,
  objectMetadataId,
  principalIds,
  accessLevels,
}: {
  tableAlias: string;
  recordShareTableExpression: string;
  objectMetadataId: string;
  principalIds: string[];
  accessLevels: RecordShareAccessLevel[];
}): { sql: string; parameters: ObjectLiteral } => {
  const parameterSuffix = randomBytes(5).toString('hex');
  const objectMetadataIdParameterName = `recordShareObjectMetadataId_${parameterSuffix}`;
  const principalIdsParameterName = `recordSharePrincipalIds_${parameterSuffix}`;
  const accessLevelsParameterName = `recordShareAccessLevels_${parameterSuffix}`;

  const recordShareAlias = escapeIdentifier(
    buildPostgresSafeAlias(`${tableAlias}_recordShare`),
  );

  const recordId = `${escapeIdentifier(tableAlias)}."id"`;
  const grantSQLConditions = [
    `${recordShareAlias}."objectMetadataId" = :${objectMetadataIdParameterName}`,
    `${recordShareAlias}."principalId" = ANY(:${principalIdsParameterName})`,
    `${recordShareAlias}."accessLevel" IN (:...${accessLevelsParameterName})`,
    `${recordShareAlias}."deletedAt" IS NULL`,
  ];

  return {
    // Not correlated to the row: Postgres reads the grants once and can OR them with an
    // indexed row filter instead of probing the share table for every row
    sql: `${recordId} = ANY(ARRAY(SELECT ${recordShareAlias}."recordId" FROM ${recordShareTableExpression} AS ${recordShareAlias} WHERE ${grantSQLConditions.join(' AND ')}))`,
    parameters: {
      [objectMetadataIdParameterName]: objectMetadataId,
      [principalIdsParameterName]: principalIds,
      [accessLevelsParameterName]: accessLevels,
    },
  };
};
