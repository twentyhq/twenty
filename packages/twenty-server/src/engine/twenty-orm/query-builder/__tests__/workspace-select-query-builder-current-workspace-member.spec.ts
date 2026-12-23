import {
  buildQueryBuilder,
  personTableShape,
} from 'src/engine/twenty-orm/query-builder/__tests__/workspace-select-query-builder-test-shapes.util';
import { type WorkspaceTableShape } from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

const tableShapeReadingCurrentWorkspaceMemberField: WorkspaceTableShape = {
  ...personTableShape,
  computedLookupShapes: [
    {
      alias: 'lookup0',
      targetObjectMetadataId: 'workspace-member-object',
      recordIdExpression: ':formulaCurrentWorkspaceMemberId::uuid',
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

describe('WorkspaceSelectQueryBuilder current workspace member', () => {
  it('should read a field of the reader as NULL, without joining, when the reader cannot read it', async () => {
    const { queryBuilder, executedStatements } = buildQueryBuilder({
      tableShape: tableShapeReadingCurrentWorkspaceMemberField,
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
