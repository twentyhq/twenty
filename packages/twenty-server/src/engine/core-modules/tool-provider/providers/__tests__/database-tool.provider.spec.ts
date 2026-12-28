import { Test } from '@nestjs/testing';

import { type DatabaseCrudOperation, ToolCategory } from 'twenty-shared/ai';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DatabaseToolProvider } from 'src/engine/core-modules/tool-provider/providers/database-tool.provider';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

describe('DatabaseToolProvider record approval', () => {
  const ids = ['first', 'second'];
  const filter = { id: { in: ids } };
  const execute = jest.fn().mockResolvedValue({ success: true, message: 'ok' });
  let provider: DatabaseToolProvider;

  beforeAll(async () => {
    const testingModule = await Test.createTestingModule({
      providers: [DatabaseToolProvider],
    })
      .useMocker(() => ({ execute }))
      .compile();

    provider = testingModule.get(DatabaseToolProvider);
  });

  beforeEach(() => {
    execute.mockClear();
  });

  const run = (
    operation: DatabaseCrudOperation,
    args: Record<string, unknown>,
    context: Partial<ToolContext> = {},
  ) =>
    provider.execute({
      descriptor: {
        name: `${operation}_items`,
        label: 'Items',
        description: '',
        category: ToolCategory.DATABASE_CRUD,
        executionRef: {
          kind: 'database_crud',
          objectNameSingular: 'item',
          operation,
        },
      },
      context: {
        requiresRecordApproval: true,
        workspaceId: 'workspace',
        authContext: {} as WorkspaceAuthContext,
        ...context,
      },
      args,
    });

  it.each([
    ['delete_one', { id: ids[0] }],
    ['delete_many', { filter }],
    ['destroy_many', { filter }],
    ['merge_many', { ids, dryRun: false }],
    ['merge_many', { ids }],
    ['merge_many', { ids, dryRun: 'true' }],
  ] as const)(
    'blocks %s before execution with no approval',
    async (operation, args) => {
      const output = await run(operation, args);

      expect(output.success).toBe(false);
      expect(output.error).toContain('propose_tool_call');
      expect(execute).not.toHaveBeenCalled();
    },
  );

  it('refuses unbound, differently scoped and differently named approvals', async () => {
    const approval = {
      approvedToolName: 'delete_many_items',
      approvedRecordIds: ids,
    };

    await run(
      'delete_many',
      { filter },
      { approvedToolName: approval.approvedToolName },
    );
    await run('destroy_many', { filter }, approval);
    await run(
      'delete_many',
      { filter: { id: { in: ['first', 'third'] } } },
      approval,
    );
    await run('delete_many', { filter: { or: [filter, {}] } }, approval);
    await run(
      'merge_many',
      { ids: [...ids].reverse() },
      { ...approval, approvedToolName: 'merge_many_items' },
    );

    expect(execute).not.toHaveBeenCalled();
  });

  it.each([
    ['delete_one', { id: ids[0] }, [ids[0]]],
    ['delete_many', { filter }, ids],
    ['destroy_many', { filter }, ids],
    ['merge_many', { ids, conflictPriorityIndex: 1, dryRun: false }, ids],
  ] as const)(
    'executes a bound %s',
    async (operation, args, approvedRecordIds) => {
      await run(operation, args, {
        approvedToolName: `${operation}_items`,
        approvedRecordIds,
      });
      expect(execute).toHaveBeenCalledTimes(1);
    },
  );

  it('keeps previews and ordinary reads available and leaves other callers alone', async () => {
    await run('merge_many', { ids, dryRun: true });
    await run('find_many', { filter });
    await run('delete_many', { filter }, { requiresRecordApproval: false });

    expect(execute).toHaveBeenCalledTimes(3);
  });
});
