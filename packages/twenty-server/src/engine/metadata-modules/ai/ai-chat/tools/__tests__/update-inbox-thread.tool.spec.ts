import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { SHARED_VALUE_JSON_SCHEMAS } from 'src/engine/core-modules/record-crud/json-schemas/shared-value-definitions.json-schema';
import { toToolJsonSchema } from 'src/engine/core-modules/record-crud/utils/to-tool-json-schema.util';
import { UpdateInboxThreadTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/update-inbox-thread.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const THREAD_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;
const QUERY_RUNNER_CONTEXT = { authContext: AUTH_CONTEXT };
const SELECTED_FIELDS = { fields: {}, aggregates: [], relations: {} };

const buildTool = () => {
  const deps = {
    sharingService: {
      getCallerWritableThreadOrThrow: jest.fn().mockResolvedValue({}),
    },
    recordFilesResolverService: {
      resolveRecordsInput: jest
        .fn()
        .mockImplementation(async ({ records }) => ({ records, notes: [] })),
    },
    commonApiContextBuilder: {
      build: jest.fn().mockResolvedValue({
        queryRunnerContext: QUERY_RUNNER_CONTEXT,
        selectedFields: SELECTED_FIELDS,
      }),
    },
    commonUpdateOneRunner: {
      execute: jest.fn().mockImplementation(async ({ data }) => ({
        results: { id: THREAD_ID, title: null, avatar: null, ...data },
      })),
    },
  };

  return {
    deps,
    tool: new UpdateInboxThreadTool(
      deps.sharingService as never,
      deps.recordFilesResolverService as never,
      deps.commonApiContextBuilder as never,
      deps.commonUpdateOneRunner as never,
    ),
  };
};

describe('UpdateInboxThreadTool', () => {
  it('updates the conversation the call is made from when no id is passed', async () => {
    const { tool, deps } = buildTool();
    const avatar = { emoji: '🚀', backgroundColor: 'blue' };

    const output = await tool.execute({
      input: { title: 'Launch plan', avatar },
      context: {
        workspaceId: WORKSPACE_ID,
        authContext: AUTH_CONTEXT,
        threadId: THREAD_ID,
      },
    });

    expect(
      deps.sharingService.getCallerWritableThreadOrThrow,
    ).toHaveBeenCalledWith({ authContext: AUTH_CONTEXT, threadId: THREAD_ID });
    expect(deps.commonUpdateOneRunner.execute).toHaveBeenCalledWith(
      {
        id: THREAD_ID,
        data: { title: 'Launch plan', avatar },
        selectedFields: SELECTED_FIELDS,
      },
      QUERY_RUNNER_CONTEXT,
    );
    expect(output).toEqual({
      success: true,
      message: 'Inbox thread updated.',
      result: { id: THREAD_ID, title: 'Launch plan', avatar },
    });
  });

  it('writes nothing to a thread the caller cannot edit', async () => {
    const { tool, deps } = buildTool();

    deps.sharingService.getCallerWritableThreadOrThrow.mockRejectedValue(
      new Error('Thread not found'),
    );

    const output = await tool.execute({
      input: { id: THREAD_ID, title: 'Renamed' },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(output).toMatchObject({
      success: false,
      error: 'Thread not found',
    });
    expect(deps.commonUpdateOneRunner.execute).not.toHaveBeenCalled();
  });

  it('refuses a call that changes neither the title nor the avatar', async () => {
    const { tool, deps } = buildTool();

    const output = await tool.execute({
      input: { id: THREAD_ID, avatar: {} },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(output).toMatchObject({
      success: false,
      error: 'Pass a title, an avatar or both.',
    });
    expect(
      deps.sharingService.getCallerWritableThreadOrThrow,
    ).not.toHaveBeenCalled();
  });

  it('describes the avatar with the schema of any Avatar field', () => {
    const { tool } = buildTool();

    expect(toToolJsonSchema(tool.inputSchema)).toMatchObject({
      properties: {
        avatar: {
          type: 'object',
          properties: SHARED_VALUE_JSON_SCHEMAS.AvatarValue.properties,
        },
      },
    });
  });
});
