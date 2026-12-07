import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { GENERIC_RECORD_TOOL_NAMES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-names.constant';
import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { MAX_INLINE_TOOL_OUTPUT_BYTES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-inline-tool-output-bytes.constant';
import { executeToolFromToolSet } from 'src/engine/core-modules/tool-provider/utils/execute-tool-from-tool-set.util';
import {
  type AgentRegistryAccess,
  AgentToolsetService,
} from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-toolset.service';
import { type AiModelConfigService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-config.service';
import { type RegisteredAiModel } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type SkillService } from 'src/engine/metadata-modules/skill/skill.service';

const COMPANY_ID = '20202020-0000-4000-8000-000000000001';

const buildCrudEntry = ({
  operation,
  approval,
}: {
  operation: 'find_one' | 'update_one' | 'create_one' | 'create_many';
  approval?: ToolIndexEntry['approval'];
}): ToolIndexEntry => {
  const name = `${operation}_${operation.endsWith('_many') ? 'companies' : 'company'}`;

  return {
    name,
    label: name,
    description: name,
    category: ToolCategory.DATABASE_CRUD,
    executionRef: {
      kind: 'database_crud',
      objectNameSingular: 'company',
      operation,
    },
    objectName: 'company',
    operation,
    ...(isDefined(approval) && { approval }),
  };
};

const TOOL_CATALOG: ToolIndexEntry[] = [
  buildCrudEntry({ operation: 'find_one' }),
  buildCrudEntry({
    operation: 'update_one',
    approval: { template: 'recordUpdate' },
  }),
  buildCrudEntry({
    operation: 'create_one',
    approval: { template: 'recordCreate' },
  }),
  buildCrudEntry({ operation: 'create_many' }),
];

const TOOL_CONTEXT = { workspaceId: 'workspace-id' };

const ASSISTANT_REGISTRY_ACCESS: AgentRegistryAccess = {
  type: 'assistant',
  toolContext: TOOL_CONTEXT,
  preloadedToolNames: [],
};

const CATALOG_REGISTRY_ACCESS: AgentRegistryAccess = {
  type: 'catalog',
  toolContext: TOOL_CONTEXT,
  categories: [ToolCategory.DATABASE_CRUD],
};

const buildToolset = async (
  registryAccess: AgentRegistryAccess,
  toolRegistryOverrides: Record<string, jest.Mock> = {},
) => {
  const toolRegistry = {
    getCatalog: jest.fn().mockResolvedValue(TOOL_CATALOG),
    getToolsByName: jest.fn().mockResolvedValue({}),
    getToolInfo: jest.fn(async (toolNames: string[]) =>
      toolNames.map((name) => ({ name })),
    ),
    suggestSimilarToolNames: jest.fn().mockResolvedValue({}),
    resolveAndExecute: jest.fn().mockResolvedValue({
      success: true,
      message: 'Found 1 record',
      result: { records: [{ id: COMPANY_ID, employees: 3 }] },
    }),
    resolveAndExecuteDatabaseCrud: jest.fn(),
    ...toolRegistryOverrides,
  };
  const service = new AgentToolsetService(
    toolRegistry as unknown as ToolRegistryService,
    {
      getNativeModelTools: jest.fn().mockReturnValue({}),
    } as unknown as AiModelConfigService,
    {} as SkillService,
  );

  const { tools } = await service.build({
    registryAccess,
    registeredModel: {} as RegisteredAiModel,
    aiDataPolicy: {
      requiredDataResidencyRegion: null,
      isZeroDataRetentionRequired: false,
      isProductImprovementDataSharingEnabled: false,
    },
    nativeToolOptions: {},
    canProposeToolCalls: true,
  });

  return { tools, toolRegistry };
};

describe('AgentToolsetService assistant toolset', () => {
  it('should offer the generic record tools directly', async () => {
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS);

    expect(Object.keys(tools)).toEqual(
      expect.arrayContaining([...GENERIC_RECORD_TOOL_NAMES, 'learn_tools']),
    );
    expect(Object.keys(tools)).not.toContain('find_one_company');
  });

  it('should not learn per-object record tools, which the record tools replace', async () => {
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS);

    const output = await executeToolFromToolSet(
      tools,
      'learn_tools',
      { toolNames: ['update_one_company'] },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({ notFound: ['update_one_company'] });
  });

  it('should return a learned schema in full even when it exceeds the inline tool output budget', async () => {
    const bulkyInputSchema = {
      type: 'object',
      description: 'x'.repeat(MAX_INLINE_TOOL_OUTPUT_BYTES * 5),
    };
    const spillToolOutputIfTooLarge = jest.fn().mockResolvedValue({
      success: true,
      message: 'Learned 1 tool: create_complete_workflow.',
      result: { spilled: true, outputRef: { fileId: 'file-1' } },
    });
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS, {
      getToolInfo: jest
        .fn()
        .mockResolvedValue([
          { name: 'create_complete_workflow', inputSchema: bulkyInputSchema },
        ]),
      spillToolOutputIfTooLarge,
    });

    const output = await executeToolFromToolSet(
      tools,
      'learn_tools',
      { toolNames: ['create_complete_workflow'] },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({
      tools: [
        { name: 'create_complete_workflow', inputSchema: bulkyInputSchema },
      ],
    });
    expect(spillToolOutputIfTooLarge).not.toHaveBeenCalled();
  });

  it('should offer per-object record tools through learn_tools to catalog agents', async () => {
    const { tools } = await buildToolset(CATALOG_REGISTRY_ACCESS);

    expect(Object.keys(tools)).not.toContain('find_records');

    const output = await executeToolFromToolSet(
      tools,
      'learn_tools',
      { toolNames: ['update_one_company'] },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({
      message: expect.stringContaining('Learned 1 tool: update_one_company'),
    });
  });

  it('should propose a generic record write as the per-object operation it runs', async () => {
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS);

    const output = await executeToolFromToolSet(
      tools,
      'propose_tool_call',
      {
        toolName: 'update_record',
        summary: 'Set the headcount',
        arguments: {
          objectName: 'company',
          id: COMPANY_ID,
          data: { employees: 5 },
        },
      },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({
      success: true,
      result: {
        status: 'pending',
        proposal: {
          toolName: 'update_one_company',
          template: 'recordUpdate',
          objectNameSingular: 'company',
          recordId: COMPANY_ID,
          arguments: { id: COMPANY_ID, employees: 5 },
          currentValues: { employees: 3 },
        },
      },
    });
  });

  it('should propose a one-record create on the create card', async () => {
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS);

    const output = await executeToolFromToolSet(
      tools,
      'propose_tool_call',
      {
        toolName: 'create_records',
        summary: 'Create Acme',
        arguments: { objectName: 'company', records: [{ name: 'Acme' }] },
      },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({
      success: true,
      result: {
        status: 'pending',
        proposal: {
          toolName: 'create_one_company',
          template: 'recordCreate',
          arguments: { name: 'Acme' },
        },
      },
    });
  });

  it('should refuse a generic record proposal on an object out of reach', async () => {
    const { tools } = await buildToolset(ASSISTANT_REGISTRY_ACCESS);

    const output = await executeToolFromToolSet(
      tools,
      'propose_tool_call',
      {
        toolName: 'update_record',
        summary: 'Set the stage',
        arguments: {
          objectName: 'opportunity',
          id: COMPANY_ID,
          data: { stage: 'WON' },
        },
      },
      ToolCategory.DATABASE_CRUD,
    );

    expect(output).toMatchObject({ success: false });
  });
});
