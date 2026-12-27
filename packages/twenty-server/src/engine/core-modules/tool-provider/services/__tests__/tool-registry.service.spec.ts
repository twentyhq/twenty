import { ToolCategory } from 'twenty-shared/ai';

import { type ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { type DefinedToolRegistryService } from 'src/engine/core-modules/tool-provider/services/defined-tool-registry.service';
import { type ToolExecutorService } from 'src/engine/core-modules/tool-provider/services/tool-executor.service';
import { ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolDescriptor } from 'src/engine/core-modules/tool-provider/types/tool-descriptor.type';
import { executeToolFromToolSet } from 'src/engine/core-modules/tool-provider/utils/execute-tool-from-tool-set.util';
import { type ToolOutputSpillService } from 'src/engine/core-modules/tool/services/tool-output-spill.service';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const execute = async (
  descriptor: Pick<
    ToolDescriptor,
    'name' | 'executionRef' | 'isReadOnly' | 'category'
  >,
  result: object,
  args: Record<string, unknown> = {},
) => {
  const spillIfTooLarge = jest.fn(async (output: ToolOutput) => output);
  const registry = new ToolRegistryService(
    [],
    {} as DefinedToolRegistryService,
    {
      dispatch: jest
        .fn()
        .mockResolvedValue({ success: true, message: 'Done', result }),
    } as unknown as ToolExecutorService,
    { spillIfTooLarge } as unknown as ToolOutputSpillService,
    {} as ExceptionHandlerService,
  );
  const tools = registry.hydrateToolSet(
    [
      {
        ...descriptor,
        label: descriptor.name,
        description: '',
        inputSchema: { type: 'object' },
      },
    ],
    { workspaceId: 'workspace-id' },
    { compactOutput: true, spillLargeOutput: true },
  );
  const output = await executeToolFromToolSet(
    tools,
    descriptor.name,
    args,
    descriptor.category,
  );

  return { output, spillIfTooLarge };
};

describe('ToolRegistryService chat output', () => {
  it('preserves explicit null and empty JSON path matches through compaction', async () => {
    const result = {
      results: [
        { path: '$.owner', value: null },
        { path: '$.rows', value: [] },
      ],
    };
    const { output } = await execute(
      {
        name: 'extract_json_paths',
        category: ToolCategory.ACTION,
        executionRef: { kind: 'static', toolId: 'extract_json_paths' },
      },
      result,
    );

    expect(output.result).toEqual(result);
  });

  it('preserves requested blank values while still compacting wildcard reads', async () => {
    const descriptor = {
      name: 'find_many_companies',
      category: ToolCategory.DATABASE_CRUD,
      isReadOnly: true,
      executionRef: {
        kind: 'database_crud',
        objectNameSingular: 'company',
        operation: 'find_many',
      },
    } as const;
    const result = { records: [{ name: 'Example', owner: null }] };
    const { output, spillIfTooLarge } = await execute(descriptor, result, {
      select: ['name', 'owner'],
    });
    const wildcard = await execute(descriptor, result, { select: ['*'] });

    expect(output.result).toEqual(result);
    expect(wildcard.output.result).toEqual({ records: [{ name: 'Example' }] });
    expect(spillIfTooLarge).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      { toolName: descriptor.name, isReadOnly: true },
    );
  });

  it('does not treat an external hint as proof a tool can safely run again', async () => {
    const { spillIfTooLarge } = await execute(
      {
        name: 'external_operation',
        category: ToolCategory.MCP,
        isReadOnly: true,
        executionRef: {
          kind: 'mcp_server_tool',
          mcpServerId: 'server',
          toolName: 'external_operation',
        },
      },
      { count: 1 },
    );

    expect(spillIfTooLarge).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ isReadOnly: false }),
    );
  });
});
