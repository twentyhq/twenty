import {
  buildQueryBuilder,
  personTableShape,
} from 'src/engine/twenty-orm/query-builder/__tests__/workspace-select-query-builder-test-shapes.util';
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

const getExecutedStatement = async (
  currentWorkspaceMemberId?: string | null,
) => {
  const { queryBuilder, executedStatements } = buildQueryBuilder({
    tableShape: tableShapeReadingCurrentWorkspaceMember,
    currentWorkspaceMemberId,
  });

  await queryBuilder.setFindOptions({ select: { id: true } }).getMany();

  return executedStatements[0];
};

describe('WorkspaceSelectQueryBuilder current workspace member', () => {
  it('should bind the reader to a computed column that reads it', async () => {
    const statement = await getExecutedStatement('member-id');

    expect(statement.text).toContain(
      '"record"."companyId" IS NOT DISTINCT FROM $1::uuid',
    );
    expect(statement.values).toEqual(['member-id']);
  });

  it('should bind null when the reader is not a member', async () => {
    expect((await getExecutedStatement(null)).values).toEqual([null]);
  });

  it('should refuse the statement when no reader was given', async () => {
    await expect(getExecutedStatement()).rejects.toThrow(
      'Parameter ":computedColumnCurrentWorkspaceMemberId" is referenced by the query but was never provided',
    );
  });
});
