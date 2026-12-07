import { createExecuteToolTool } from 'src/engine/core-modules/tool-provider/tools/execute-tool.tool';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

describe('createExecuteToolTool', () => {
  const context = {} as ToolContext;

  const buildRegistry = () => ({
    resolveAndExecute: jest
      .fn()
      .mockResolvedValue({ success: true, result: {} }),
  });

  it('executes tools the predicate allows', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context, {
      isToolAllowed: (toolName) => toolName === 'find_many_people',
    });

    const result = await executeTool.execute({
      toolName: 'find_many_people',
      arguments: {},
    });

    expect(toolRegistry.resolveAndExecute).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(true);
  });

  it('refuses tools the predicate rejects without touching the registry', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context, {
      isToolAllowed: (toolName) => toolName === 'find_many_people',
    });

    const result = await executeTool.execute({
      toolName: 'create_one_workflow',
      arguments: {},
    });

    expect(toolRegistry.resolveAndExecute).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });

  it('refuses a call without a tool name without touching the registry', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context);

    const result = await executeTool.execute({ arguments: {} });

    expect(toolRegistry.resolveAndExecute).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.error).toContain('toolName is missing');
  });

  it('refuses a call without any input, as MCP can send', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context);

    const result = await executeTool.execute(undefined);

    expect(toolRegistry.resolveAndExecute).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(result.error).toContain('toolName is missing');
  });

  it('lets a call without a tool name through validation so it gets the correction', async () => {
    const executeTool = createExecuteToolTool(buildRegistry(), context);

    const validation = await executeTool.inputSchema.validate?.({
      arguments: { limit: 5 },
    });

    expect(validation?.success).toBe(true);
  });

  it('still advertises toolName as required', async () => {
    const executeTool = createExecuteToolTool(buildRegistry(), context);

    const advertisedSchema = await executeTool.inputSchema.jsonSchema;

    expect(advertisedSchema.required).toEqual(['toolName', 'arguments']);
  });

  it('rejects a call without arguments at validation', async () => {
    const executeTool = createExecuteToolTool(buildRegistry(), context);

    const validation = await executeTool.inputSchema.validate?.({
      toolName: 'find_many_people',
    });

    expect(validation?.success).toBe(false);
  });

  it('executes a call nested inside arguments', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context, {
      isToolAllowed: (toolName) => toolName === 'search_output',
    });

    const result = await executeTool.execute({
      arguments: {
        toolName: 'search_output',
        arguments: { pattern: 'needle' },
      },
    });

    expect(toolRegistry.resolveAndExecute).toHaveBeenCalledTimes(1);
    expect(toolRegistry.resolveAndExecute).toHaveBeenCalledWith(
      'search_output',
      { pattern: 'needle' },
      context,
      expect.anything(),
    );
    expect(result.success).toBe(true);
  });

  it('applies the predicate to a call nested inside arguments', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context, {
      isToolAllowed: (toolName) => toolName === 'search_output',
    });

    const result = await executeTool.execute({
      arguments: { toolName: 'create_one_workflow', arguments: {} },
    });

    expect(toolRegistry.resolveAndExecute).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
  });

  it('executes any tool when no predicate is provided', async () => {
    const toolRegistry = buildRegistry();

    const executeTool = createExecuteToolTool(toolRegistry, context);

    const result = await executeTool.execute({
      toolName: 'find_many_people',
      arguments: {},
    });

    expect(toolRegistry.resolveAndExecute).toHaveBeenCalledTimes(1);
    expect(result.success).toBe(true);
  });
});
