/* @license Enterprise */

import { RecordShareAccessLevel } from 'twenty-shared/types';

import { buildRecordShareSQLCondition } from 'src/engine/permissions/internal/record-share/utils/build-record-share-sql-condition.util';
import { compileNamedParameters } from 'src/engine/workspace-query-executor/utils/compile-named-parameters.util';

const OBJECT_METADATA_ID = 'object-metadata-1';
const PRINCIPAL_IDS = ['principal-1', 'principal-2'];
const ACCESS_LEVELS = [
  RecordShareAccessLevel.READ_WRITE,
  RecordShareAccessLevel.FULL,
];

const build = () =>
  buildRecordShareSQLCondition({
    tableAlias: 'company',
    recordShareTableExpression: '"workspace_abc"."recordShare"',
    objectMetadataId: OBJECT_METADATA_ID,
    principalIds: PRINCIPAL_IDS,
    accessLevels: ACCESS_LEVELS,
  });

describe('buildRecordShareSQLCondition', () => {
  it('should match the record id against the grants read once', () => {
    const { sql, parameters } = build();
    const parameterNames = Object.keys(parameters);

    const [objectMetadataIdParameterName] = parameterNames.filter((name) =>
      name.startsWith('recordShareObjectMetadataId_'),
    );
    const [principalIdsParameterName] = parameterNames.filter((name) =>
      name.startsWith('recordSharePrincipalIds_'),
    );
    const [accessLevelsParameterName] = parameterNames.filter((name) =>
      name.startsWith('recordShareAccessLevels_'),
    );

    expect(sql).toBe(
      `"company"."id" = ANY(ARRAY(SELECT "company_recordShare"."recordId" FROM "workspace_abc"."recordShare" AS "company_recordShare" WHERE "company_recordShare"."objectMetadataId" = :${objectMetadataIdParameterName} AND "company_recordShare"."principalId" = ANY(:${principalIdsParameterName}) AND "company_recordShare"."accessLevel" IN (:...${accessLevelsParameterName}) AND "company_recordShare"."deletedAt" IS NULL))`,
    );
    expect(parameters).toEqual({
      [objectMetadataIdParameterName]: OBJECT_METADATA_ID,
      [principalIdsParameterName]: PRINCIPAL_IDS,
      [accessLevelsParameterName]: ACCESS_LEVELS,
    });
  });

  it('should compile to positional parameters with the access levels spread', () => {
    const { sql, parameters } = build();

    expect(compileNamedParameters(sql, parameters)).toEqual({
      text: '"company"."id" = ANY(ARRAY(SELECT "company_recordShare"."recordId" FROM "workspace_abc"."recordShare" AS "company_recordShare" WHERE "company_recordShare"."objectMetadataId" = $1 AND "company_recordShare"."principalId" = ANY($2) AND "company_recordShare"."accessLevel" IN ($3, $4) AND "company_recordShare"."deletedAt" IS NULL))',
      values: [
        OBJECT_METADATA_ID,
        PRINCIPAL_IDS,
        RecordShareAccessLevel.READ_WRITE,
        RecordShareAccessLevel.FULL,
      ],
    });
  });

  it('should use distinct parameter names on every call', () => {
    const first = build();
    const second = build();

    expect(
      Object.keys(first.parameters).filter(
        (parameterName) => parameterName in second.parameters,
      ),
    ).toEqual([]);
  });

  it('should escape the alias it derives', () => {
    const { sql } = buildRecordShareSQLCondition({
      tableAlias: 'per"son',
      recordShareTableExpression: '"workspace_abc"."recordShare"',
      objectMetadataId: OBJECT_METADATA_ID,
      principalIds: PRINCIPAL_IDS,
      accessLevels: ACCESS_LEVELS,
    });

    expect(sql).toContain('AS "per""son_recordShare"');
    expect(sql).toContain('"per""son"."id" = ANY(');
  });

  it('should keep the record share alias distinct from a 63-byte table alias', () => {
    const tableAlias =
      'customLeafRecord_parentCollectionId_containerId_securityGroupId';

    const { sql } = buildRecordShareSQLCondition({
      tableAlias,
      recordShareTableExpression: '"workspace_abc"."recordShare"',
      objectMetadataId: OBJECT_METADATA_ID,
      principalIds: PRINCIPAL_IDS,
      accessLevels: ACCESS_LEVELS,
    });

    const [, recordShareAlias] = sql.match(/AS "([^"]+)" WHERE/) ?? [];

    expect(Buffer.byteLength(recordShareAlias)).toBeLessThanOrEqual(63);
    expect(recordShareAlias).not.toBe(tableAlias);
    expect(sql).toContain(
      `"${tableAlias}"."id" = ANY(ARRAY(SELECT "${recordShareAlias}"."recordId"`,
    );
  });
});
