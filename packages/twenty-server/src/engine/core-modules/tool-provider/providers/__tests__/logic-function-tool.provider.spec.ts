import { Test } from '@nestjs/testing';

import { ToolCategory } from 'twenty-shared/ai';

import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LogicFunctionToolProvider } from 'src/engine/core-modules/tool-provider/providers/logic-function-tool.provider';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';

describe('LogicFunctionToolProvider', () => {
  it('runs the function within the limits of the caller', async () => {
    const limits: AccessLimit[] = [
      { type: 'agent', agentId: 'inherited-agent-id' },
    ];
    const execute = jest.fn().mockResolvedValue({ data: { done: true } });

    const module = await Test.createTestingModule({
      providers: [
        LogicFunctionToolProvider,
        { provide: LogicFunctionExecutorService, useValue: { execute } },
        {
          provide: WorkspaceManyOrAllFlatEntityMapsCacheService,
          useValue: {},
        },
      ],
    }).compile();

    const output = await module.get(LogicFunctionToolProvider).execute({
      descriptor: {
        name: 'enrich',
        label: 'enrich',
        description: 'Enrich a company',
        category: ToolCategory.LOGIC_FUNCTION,
        executionRef: {
          kind: 'logic_function',
          logicFunctionId: 'logic-function-id',
        },
      },
      args: {},
      context: {
        workspaceId: 'workspace-id',
        authContext: { type: 'user', limits } as WorkspaceAuthContext,
      },
    });

    expect(output.success).toBe(true);
    expect(execute).toHaveBeenCalledWith(expect.objectContaining({ limits }));
  });
});
