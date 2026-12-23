import {
  buildQueryBuilder,
  personTableShape,
} from 'src/engine/twenty-orm/query-builder/__tests__/workspace-select-query-builder-test-shapes.util';
import { COMPUTED_COLUMN_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME } from 'src/engine/twenty-orm/table-shape/constants/computed-column-current-workspace-member-id-parameter-name.constant';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const tableShapeReadingCurrentWorkspaceMember: WorkspaceTableShape = {
  ...personTableShape,
  computedColumnShapes: [
    {
      columnName: 'isOwnedByReader',
      sqlType: 'boolean',
      expression:
        '("record"."companyId" IS NOT DISTINCT FROM :computedColumnCurrentWorkspaceMemberId::uuid)',
      dependencies: [],
    },
  ],
};

const tableShapeReadingCurrentWorkspaceMemberField: WorkspaceTableShape = {
  ...personTableShape,
  computedLookupShapes: [
    {
      alias: 'lookup0',
      targetObjectMetadataId: 'workspace-member-object',
      recordIdExpression: ':computedColumnCurrentWorkspaceMemberId::uuid',
    },
  ],
  computedColumnShapes: [
    {
      columnName: 'readerName',
      sqlType: 'text',
      expression: '"lookup0"."name"',
      dependencies: [
        { alias: 'lookup0', fieldMetadataId: 'workspace-member-name' },
      ],
    },
  ],
};

const buildContextParameters = (currentWorkspaceMemberId: string | null) => ({
  [COMPUTED_COLUMN_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME]:
    currentWorkspaceMemberId,
});

const buildQueryBuilderReadingCurrentWorkspaceMember = (
  contextParameters?: Record<string, unknown>,
) =>
  buildQueryBuilder({
    tableShape: tableShapeReadingCurrentWorkspaceMember,
    contextParameters,
  });

const getExecutedStatement = async (
  contextParameters?: Record<string, unknown>,
) => {
  const { queryBuilder, executedStatements } =
    buildQueryBuilderReadingCurrentWorkspaceMember(contextParameters);

  await queryBuilder.setFindOptions({ select: { id: true } }).getMany();

  return executedStatements[0];
};

describe('WorkspaceSelectQueryBuilder current workspace member', () => {
  it('should bind the reader to a computed column that reads it', async () => {
    const statement = await getExecutedStatement(
      buildContextParameters('member-id'),
    );

    expect(statement.text).toContain(
      '"record"."companyId" IS NOT DISTINCT FROM $1::uuid',
    );
    expect(statement.values).toEqual(['member-id']);
  });

  it('should bind null when the reader is not a member', async () => {
    const statement = await getExecutedStatement(buildContextParameters(null));

    expect(statement.values).toEqual([null]);
  });

  it('should refuse the statement when no reader was given', async () => {
    await expect(getExecutedStatement()).rejects.toThrow(
      'Parameter ":computedColumnCurrentWorkspaceMemberId" is referenced by the query but was never provided',
    );
  });

  it('should keep the reader of the query context when a parameter takes its name', async () => {
    const { queryBuilder, executedStatements } =
      buildQueryBuilderReadingCurrentWorkspaceMember(
        buildContextParameters('member-id'),
      );

    await queryBuilder
      .setParameter(
        COMPUTED_COLUMN_CURRENT_WORKSPACE_MEMBER_ID_PARAMETER_NAME,
        'another-member-id',
      )
      .getMany();

    expect(executedStatements[0].values).toEqual(['member-id']);
  });

  it('should bind the reader to a count and to a cloned builder', async () => {
    const { queryBuilder, executedStatements } =
      buildQueryBuilderReadingCurrentWorkspaceMember(
        buildContextParameters('member-id'),
      );

    await queryBuilder.where('person.isOwnedByReader = TRUE').getCount();
    await queryBuilder.clone().getMany();

    expect(executedStatements.map(({ values }) => values)).toEqual([
      ['member-id'],
      ['member-id'],
    ]);
  });

  it('should read a field of the reader as NULL, without joining, when the reader cannot read it', async () => {
    const { queryBuilder, executedStatements } = buildQueryBuilder({
      tableShape: tableShapeReadingCurrentWorkspaceMemberField,
      contextParameters: buildContextParameters('member-id'),
      recordReadRestrictions: {
        unreadableFieldMetadataIds: new Set(['workspace-member-name']),
        unreadableObjectMetadataIds: new Set(),
      },
    });

    await queryBuilder.getMany();

    expect(executedStatements[0].text).toContain('NULL::text AS "readerName"');
    expect(executedStatements[0].text).not.toContain('JOIN');
    expect(executedStatements[0].values).toEqual([]);
  });
});
