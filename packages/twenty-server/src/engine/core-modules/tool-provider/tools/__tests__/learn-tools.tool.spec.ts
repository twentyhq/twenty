import { PermissionFlagType } from 'twenty-shared/constants';

import { createLearnToolsTool } from 'src/engine/core-modules/tool-provider/tools/learn-tools.tool';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';

describe('createLearnToolsTool', () => {
  const context = {} as ToolContext;

  it('suggests similar names when a tool name is not found', async () => {
    const toolRegistry = {
      getToolInfo: jest.fn().mockResolvedValue([]),
      suggestSimilarToolNames: jest
        .fn()
        .mockResolvedValue({ group_by_person: ['group_by_people'] }),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };

    const learnTools = createLearnToolsTool(toolRegistry, context);

    const result = await learnTools.execute({
      toolNames: ['group_by_person'],
      aspects: ['description', 'schema'],
    });

    expect(result.notFound).toEqual(['group_by_person']);
    expect(result.suggestions).toEqual({
      group_by_person: ['group_by_people'],
    });
    expect(result.message).toContain(
      'group_by_person (similar names: group_by_people)',
    );
  });

  it('does not look up suggestions when every tool resolves', async () => {
    const suggestSimilarToolNames = jest.fn();
    const toolRegistry = {
      getToolInfo: jest
        .fn()
        .mockResolvedValue([
          { name: 'group_by_people', description: 'Group people' },
        ]),
      suggestSimilarToolNames,
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };

    const learnTools = createLearnToolsTool(toolRegistry, context);

    const result = await learnTools.execute({
      toolNames: ['group_by_people'],
      aspects: ['description'],
    });

    expect(result.suggestions).toBeUndefined();
    expect(suggestSimilarToolNames).not.toHaveBeenCalled();
    expect(result.message).toBe('Available: group_by_people.');
  });

  it('lists every available tool', async () => {
    const toolRegistry = {
      getToolInfo: jest
        .fn()
        .mockResolvedValue([
          { name: 'find_many_people' },
          { name: 'group_by_people' },
        ]),
      suggestSimilarToolNames: jest.fn(),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };

    const learnTools = createLearnToolsTool(toolRegistry, context);

    const result = await learnTools.execute({
      toolNames: ['find_many_people', 'group_by_people'],
      aspects: ['description'],
    });

    expect(result.message).toBe(
      'Available: find_many_people, group_by_people.',
    );
  });

  it('reports disallowed names as not found and scopes suggestions to allowed tools', async () => {
    const toolRegistry = {
      getToolInfo: jest.fn().mockResolvedValue([]),
      suggestSimilarToolNames: jest.fn().mockResolvedValue({}),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };
    const isToolAllowed = (toolName: string) =>
      !toolName.startsWith('code_interpreter');

    const learnTools = createLearnToolsTool(toolRegistry, context, {
      isToolAllowed,
    });

    const result = await learnTools.execute({
      toolNames: ['code_interpreter'],
      aspects: ['description'],
    });

    expect(toolRegistry.getToolInfo).toHaveBeenCalledTimes(1);
    expect(toolRegistry.getToolInfo).toHaveBeenCalledWith([], context, [
      'description',
    ]);
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledTimes(1);
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledWith(
      ['code_interpreter'],
      context,
      isToolAllowed,
    );
    expect(result.notFound).toEqual(['code_interpreter']);
    expect(result.suggestions).toBeUndefined();
    expect(result.message).toContain(
      'No match in this catalog: code_interpreter.',
    );
  });

  it('reports a misspelled name outside the allowed set with its suggestions', async () => {
    const toolRegistry = {
      getToolInfo: jest.fn().mockResolvedValue([{ name: 'create_one_note' }]),
      suggestSimilarToolNames: jest.fn().mockResolvedValue({
        create_one_noteTarget: ['create_one_note_target'],
      }),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };

    const allowed = new Set(['create_one_note', 'create_one_note_target']);
    const isToolAllowed = (toolName: string) => allowed.has(toolName);
    const learnTools = createLearnToolsTool(toolRegistry, context, {
      isToolAllowed,
    });

    const result = await learnTools.execute({
      toolNames: ['create_one_note', 'create_one_noteTarget'],
      aspects: ['description'],
    });

    expect(toolRegistry.getToolInfo).toHaveBeenCalledTimes(1);
    expect(toolRegistry.getToolInfo).toHaveBeenCalledWith(
      ['create_one_note'],
      context,
      ['description'],
    );
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledTimes(1);
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledWith(
      ['create_one_noteTarget'],
      context,
      isToolAllowed,
    );
    expect(result.notFound).toEqual(['create_one_noteTarget']);
    expect(result.suggestions).toEqual({
      create_one_noteTarget: ['create_one_note_target'],
    });
    expect(result.message).toContain(
      'create_one_noteTarget (similar names: create_one_note_target)',
    );
  });

  it('only learns tools the predicate allows', async () => {
    const toolRegistry = {
      getToolInfo: jest.fn().mockResolvedValue([{ name: 'find_many_people' }]),
      suggestSimilarToolNames: jest.fn().mockResolvedValue({}),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };
    const isToolAllowed = (toolName: string) => toolName === 'find_many_people';

    const learnTools = createLearnToolsTool(toolRegistry, context, {
      isToolAllowed,
    });

    const result = await learnTools.execute({
      toolNames: ['find_many_people', 'create_one_workflow'],
      aspects: ['description'],
    });

    expect(toolRegistry.getToolInfo).toHaveBeenCalledTimes(1);
    expect(toolRegistry.getToolInfo).toHaveBeenCalledWith(
      ['find_many_people'],
      context,
      ['description'],
    );
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledTimes(1);
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledWith(
      ['create_one_workflow'],
      context,
      isToolAllowed,
    );
    expect(result.tools).toEqual([{ name: 'find_many_people' }]);
    expect(result.notFound).toEqual(['create_one_workflow']);
    expect(result.suggestions).toBeUndefined();
  });

  it('defers the schemas that do not fit together and says to ask again', async () => {
    const firstToolInfo = {
      name: 'save_workflow',
      inputSchema: { type: 'object', description: 'x'.repeat(800) },
    };
    const secondToolInfo = {
      name: 'update_workflow_run',
      inputSchema: { type: 'object', description: 'x'.repeat(800) },
    };

    const learnTools = createLearnToolsTool(
      {
        getToolInfo: jest
          .fn()
          .mockResolvedValue([firstToolInfo, secondToolInfo]),
        suggestSimilarToolNames: jest.fn(),
        findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
      },
      context,
      { maxInlineOutputBytes: 1_000 },
    );

    const result = await learnTools.execute({
      toolNames: ['save_workflow', 'update_workflow_run'],
      aspects: ['schema'],
    });

    expect(result.tools).toEqual([firstToolInfo]);
    expect(result.deferredToolNames).toEqual(['update_workflow_run']);
    expect(result.message).toContain(
      'Call learn_tools again for: update_workflow_run.',
    );
  });

  it('separates available, deferred, unknown and denied names in a mixed result', async () => {
    const availableTool = {
      name: 'list_record_page_layouts',
      inputSchema: { type: 'object' },
    };
    const toolRegistry = {
      getToolInfo: jest
        .fn()
        .mockResolvedValue([
          availableTool,
          { name: 'get_view', inputSchema: { description: 'x'.repeat(200) } },
        ]),
      suggestSimilarToolNames: jest
        .fn()
        .mockResolvedValue({ list_view: ['list_views'] }),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([
        {
          name: 'create_complete_dashboard',
          missingPermissionFlags: [PermissionFlagType.LAYOUTS],
        },
      ]),
    };

    const learnTools = createLearnToolsTool(toolRegistry, context, {
      maxInlineOutputBytes: 100,
    });

    const result = await learnTools.execute({
      toolNames: [
        'create_complete_dashboard',
        'list_record_page_layouts',
        'list_view',
        'get_view',
      ],
      aspects: ['schema'],
    });

    expect(toolRegistry.findPermissionDeniedTools).toHaveBeenCalledWith({
      context,
      toolNames: ['create_complete_dashboard', 'list_view'],
    });
    expect(result.tools).toEqual([availableTool]);
    expect(result.deferredToolNames).toEqual(['get_view']);
    expect(result.permissionDenied).toEqual([
      {
        name: 'create_complete_dashboard',
        missingPermission: 'the "Layouts" permission',
      },
    ]);
    expect(result.notFound).toEqual(['list_view']);
    expect(toolRegistry.suggestSimilarToolNames).toHaveBeenCalledWith(
      ['list_view'],
      context,
      undefined,
    );
    expect(result.message.split('\n')).toEqual([
      'Available: list_record_page_layouts.',
      'Deferred to fit the response limit. Call learn_tools again for: get_view.',
      'No match in this catalog: list_view (similar names: list_views). Confirm corrected names with learn_tools.',
      'Denied for this role: create_complete_dashboard needs the "Layouts" permission. Do not retry or bypass this restriction. Tell the user which permission is missing and what you can still do. A workspace admin can grant it in Settings → Members → Roles.',
    ]);
  });

  it('does not suggest another lookup for a denied tool', async () => {
    const suggestSimilarToolNames = jest.fn();
    const tool = createLearnToolsTool(
      {
        getToolInfo: jest.fn().mockResolvedValue([]),
        suggestSimilarToolNames,
        findPermissionDeniedTools: jest.fn().mockResolvedValue([
          {
            name: 'create_complete_dashboard',
            missingPermissionFlags: [PermissionFlagType.LAYOUTS],
          },
        ]),
      },
      context,
    );

    const result = await tool.execute({
      toolNames: ['create_complete_dashboard'],
      aspects: ['schema'],
    });

    expect(result.notFound).toEqual([]);
    expect(suggestSimilarToolNames).not.toHaveBeenCalled();
    expect(result.message).toContain('Do not retry');
    expect(result.message).not.toContain('learn_tools');
  });

  it('keeps a tool outside the allowed set under notFound whatever permission it needs', async () => {
    const toolRegistry = {
      getToolInfo: jest.fn().mockResolvedValue([]),
      suggestSimilarToolNames: jest.fn().mockResolvedValue({}),
      findPermissionDeniedTools: jest.fn().mockResolvedValue([]),
    };

    const learnTools = createLearnToolsTool(toolRegistry, context, {
      isToolAllowed: () => false,
    });

    const result = await learnTools.execute({
      toolNames: ['create_complete_dashboard'],
      aspects: ['description'],
    });

    expect(toolRegistry.findPermissionDeniedTools).not.toHaveBeenCalled();
    expect(result.permissionDenied).toBeUndefined();
    expect(result.notFound).toEqual(['create_complete_dashboard']);
  });
});
