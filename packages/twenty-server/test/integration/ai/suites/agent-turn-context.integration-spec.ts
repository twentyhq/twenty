import { randomUUID } from 'node:crypto';

import { writeFileSync } from 'node:fs';

import { type LanguageModelV4ToolResultPart } from '@ai-sdk/provider';
import gql from 'graphql-tag';
import { TEST_AI_MODEL_ID } from 'test/integration/constants/test-ai-model-ids.constants';
import { createManyOperation } from 'test/integration/graphql/utils/create-many-operation.util';
import { createOneOperation } from 'test/integration/graphql/utils/create-one-operation.util';
import { destroyOneOperation } from 'test/integration/graphql/utils/destroy-one-operation.util';
import { createOneAgent } from 'test/integration/metadata/suites/agent/utils/create-one-agent.util';
import { deleteOneAgent } from 'test/integration/metadata/suites/agent/utils/delete-one-agent.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { type AiChatAssistantProfile } from 'twenty-shared/ai';
import { type CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { createScriptedLanguageModel } from 'test/utils/create-scripted-language-model.util';

import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const schema = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const USAGE = {
  inputTokens: {
    total: 1,
    noCache: 1,
    cacheRead: undefined,
    cacheWrite: undefined,
  },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

type ModelCall = {
  toolNames: string[];
  systemPrompt: string;
};

// The model answers at once, so a test sees what a turn offers it before any tool runs
const mockAnsweringModel = (): ModelCall[] => {
  const calls: ModelCall[] = [];
  const model = createScriptedLanguageModel((options) => {
    calls.push({
      toolNames: (options.tools ?? []).map((tool) => tool.name).sort(),
      systemPrompt: options.prompt
        .flatMap((message) =>
          message.role === 'system' ? [message.content] : [],
        )
        .join('\n\n'),
    });

    return {
      content: [{ type: 'text', text: 'Done' }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: USAGE,
    };
  });

  jest
    .spyOn(
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      ),
      'resolveModelForAgent',
    )
    .mockReturnValue({
      modelId: TEST_AI_MODEL_ID,
      sdkPackage: '@ai-sdk/openai',
      model,
    });

  return calls;
};

const mockRecordReadingModel = (findRecordsInput: Record<string, unknown>) => {
  const toolResults: LanguageModelV4ToolResultPart[] = [];
  const model = createScriptedLanguageModel((options, callIndex) => {
    if (callIndex === 0) {
      return {
        content: [
          {
            type: 'tool-call',
            toolCallId: 'find-records-1',
            toolName: 'find_records',
            input: JSON.stringify(findRecordsInput),
          },
        ],
        finishReason: { unified: 'tool-calls', raw: undefined },
        usage: USAGE,
      };
    }

    toolResults.push(
      ...options.prompt.flatMap((message) =>
        message.role === 'tool'
          ? message.content.filter(
              (part): part is LanguageModelV4ToolResultPart =>
                part.type === 'tool-result',
            )
          : [],
      ),
    );

    return {
      content: [{ type: 'text', text: 'Done' }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: USAGE,
    };
  });

  jest
    .spyOn(
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      ),
      'resolveModelForAgent',
    )
    .mockReturnValue({
      modelId: TEST_AI_MODEL_ID,
      sdkPackage: '@ai-sdk/openai',
      model,
    });

  return toolResults;
};

const sendChatMessageAndWaitForReply = async (threadId: string) => {
  jest
    .spyOn(
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      ),
      'getAvailableModels',
    )
    .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);

  const response = await makeMetadataApiRequest({
    query: gql`
      mutation SendChatMessage(
        $threadId: UUID!
        $text: String!
        $messageId: UUID!
      ) {
        sendChatMessage(
          threadId: $threadId
          text: $text
          messageId: $messageId
        ) {
          queued
        }
      }
    `,
    variables: { threadId, text: 'Hello', messageId: randomUUID() },
  });

  expect(response.body.errors).toBeUndefined();

  await expectEventually(async () => {
    const [assistantMessage] = await global.testDataSource.query(
      `SELECT id FROM "${schema}"."inboxMessage" WHERE "threadId" = $1 AND role = 'assistant'`,
      [threadId],
    );

    expect(assistantMessage).toBeDefined();
  });
};

const recordSystemPrompt = (name: string, systemPrompt: string) => {
  if (process.env.AGENT_TURN_CONTEXT_PROMPT_DIR) {
    writeFileSync(
      `${process.env.AGENT_TURN_CONTEXT_PROMPT_DIR}/${name}.txt`,
      systemPrompt,
    );
  }
};

describe('what an agent turn offers the model (integration)', () => {
  let originalAssistantProfile: AiChatAssistantProfile;
  const assistantDisplayName = 'Scout';
  const setAssistantProfile = async (
    aiChatAssistantProfile: AiChatAssistantProfile,
  ) => {
    await getCoreRepository<WorkspaceEntity>(WorkspaceEntity).update(
      SEED_APPLE_WORKSPACE_ID,
      { aiChatAssistantProfile },
    );
    await getAppProviderByClassName<CoreEntityCacheService>(
      'CoreEntityCacheService',
    ).invalidate('workspaceEntity', SEED_APPLE_WORKSPACE_ID);
  };

  beforeAll(async () => {
    const workspace = await getCoreRepository<WorkspaceEntity>(
      WorkspaceEntity,
    ).findOneByOrFail({
      id: SEED_APPLE_WORKSPACE_ID,
    });

    originalAssistantProfile = workspace.aiChatAssistantProfile;
    await setAssistantProfile({
      ...originalAssistantProfile,
      displayName: assistantDisplayName,
    });
  });

  afterAll(async () => {
    await setAssistantProfile(originalAssistantProfile);
  });
  afterEach(() => jest.restoreAllMocks());

  it('offers a chat turn the assistant tools', async () => {
    const calls = mockAnsweringModel();
    const aiModelRegistryService =
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      );

    jest
      .spyOn(aiModelRegistryService, 'getAvailableModels')
      .mockReturnValue([{ modelId: TEST_AI_MODEL_ID }] as never);
    const threadId = randomUUID();

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation SendChatMessage(
          $threadId: UUID!
          $text: String!
          $messageId: UUID!
        ) {
          sendChatMessage(
            threadId: $threadId
            text: $text
            messageId: $messageId
          ) {
            queued
          }
        }
      `,
      variables: { threadId, text: 'Hello', messageId: randomUUID() },
    });

    expect(response.body.errors).toBeUndefined();

    await expectEventually(async () => {
      const [assistantMessage] = await global.testDataSource.query(
        `SELECT id FROM "${schema}"."inboxMessage" WHERE "threadId" = $1 AND role = 'assistant'`,
        [threadId],
      );

      expect(assistantMessage).toBeDefined();
    });

    expect(calls).toHaveLength(1);
    expect(calls[0].toolNames).toMatchSnapshot();
    for (const section of [
      '## User Context',
      '## Available Tools',
      '### Pre-loaded Tools (ready to use now)',
      '### Tool Catalog by Category',
      '## Available Skills',
    ]) {
      expect(calls[0].systemPrompt).toContain(section);
    }
    expect(calls[0].systemPrompt).toContain(
      `Your display name in this workspace is ${JSON.stringify(assistantDisplayName)}.`,
    );
    recordSystemPrompt('chat', calls[0].systemPrompt);

    await destroyAgentChatThread({ threadId });
  });

  it('lets a chat turn read records with a generic record tool and a relation filter', async () => {
    // own records: seeded companies and people can be changed by other suites in the shard
    const companyName = `Turn context company ${randomUUID()}`;
    const {
      data: { createOneResponse: company },
    } = await createOneOperation({
      objectMetadataSingularName: 'company',
      input: { name: companyName },
    });
    const {
      data: { createdRecords: companyPeople },
    } = await createManyOperation({
      objectMetadataSingularName: 'person',
      objectMetadataPluralName: 'people',
      data: [
        { name: { firstName: 'Ada', lastName: 'Turn' }, companyId: company.id },
        {
          name: { firstName: 'Grace', lastName: 'Turn' },
          companyId: company.id,
        },
      ],
    });
    const companyPersonIds = companyPeople.map(({ id }) => id);
    const threadId = randomUUID();

    try {
      const toolResults = mockRecordReadingModel({
        objectName: 'person',
        select: ['id'],
        filter: { company: { name: { eq: companyName } } },
        limit: 100,
      });

      await sendChatMessageAndWaitForReply(threadId);

      // the assistant row can be checkpointed before the model sees the tool result
      await expectEventually(() => expect(toolResults).toHaveLength(1));
      expect(toolResults[0].output).toMatchObject({
        type: 'json',
        value: {
          success: true,
          result: {
            records: expect.arrayContaining(
              companyPersonIds.map((id) => expect.objectContaining({ id })),
            ),
          },
          recordReferences: expect.arrayContaining([
            expect.objectContaining({
              chatReference: expect.stringMatching(
                new RegExp(
                  `^\\[\\[record:person:(${companyPersonIds.join('|')}):`,
                ),
              ),
            }),
          ]),
        },
      });
      expect(JSON.stringify(toolResults[0].output)).toContain(
        `"count":"${companyPersonIds.length}"`,
      );
    } finally {
      for (const recordId of companyPersonIds) {
        await destroyOneOperation({
          objectMetadataSingularName: 'person',
          recordId,
        });
      }
      await destroyOneOperation({
        objectMetadataSingularName: 'company',
        recordId: company.id,
      });
      await destroyAgentChatThread({ threadId });
    }
  });

  it('offers a runAgent call its agent tools', async () => {
    const calls = mockAnsweringModel();
    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: {
        label: 'Turn context agent role',
        description: 'Reads every record',
        canUpdateAllSettings: false,
        canAccessAllTools: false,
        canReadAllObjectRecords: true,
        canUpdateAllObjectRecords: false,
        canSoftDeleteAllObjectRecords: false,
        canDestroyAllObjectRecords: false,
        canBeAssignedToUsers: false,
        canBeAssignedToAgents: true,
        canBeAssignedToApiKeys: false,
      },
    });
    const roleId = roleData.createOneRole.id;
    const { data } = await createOneAgent({
      expectToFail: false,
      input: {
        label: 'Turn Context Agent',
        prompt: 'Answer what you are asked',
        modelId: TEST_AI_MODEL_ID,
        roleId,
      },
    });
    const agentId = data.createOneAgent.id;
    const [{ universalIdentifier }] = await global.testDataSource.query(
      `SELECT "universalIdentifier" FROM core.agent WHERE id = $1`,
      [agentId],
    );

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation RunAgent($input: RunAgentInput!) {
          runAgent(input: $input) {
            status
          }
        }
      `,
      variables: {
        input: {
          agentUniversalIdentifier: universalIdentifier,
          input: [{ role: 'user', content: 'Hello' }],
        },
      },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.runAgent.status).toBe('COMPLETED');
    expect(calls).toHaveLength(1);
    expect(calls[0].toolNames).toMatchSnapshot();
    for (const section of [
      'invoked programmatically',
      'wait_for_event',
      'Answer what you are asked',
      '### Tool Catalog by Category',
      'Current date and time:',
    ]) {
      expect(calls[0].systemPrompt).toContain(section);
    }
    expect(calls[0].systemPrompt).not.toContain(
      'Your display name in this workspace',
    );
    recordSystemPrompt('run-agent', calls[0].systemPrompt);

    await deleteOneAgent({ expectToFail: false, input: { id: agentId } });
    await deleteOneRole({ expectToFail: false, input: { idToDelete: roleId } });
  });
});
