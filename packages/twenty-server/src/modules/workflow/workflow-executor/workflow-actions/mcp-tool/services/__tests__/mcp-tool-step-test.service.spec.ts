import { Test } from '@nestjs/testing';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { McpToolCallService } from 'src/modules/workflow/workflow-executor/workflow-actions/mcp-tool/services/mcp-tool-call.service';
import { McpToolStepTestService } from 'src/modules/workflow/workflow-executor/workflow-actions/mcp-tool/services/mcp-tool-step-test.service';

const WORKSPACE_CUSTOM_APPLICATION_ID = 'workspace-custom-application-id';
const DOCS_APPLICATION_ID = 'docs-application-id';

const setup = async ({
  unauthorizedApplicationIds,
}: {
  unauthorizedApplicationIds: string[];
}) => {
  const callTool = jest.fn().mockResolvedValue({
    status: 'succeeded',
    result: { content: [] },
  });

  const testingModule = await Test.createTestingModule({
    providers: [
      McpToolStepTestService,
      {
        provide: McpToolCallService,
        useValue: {
          findServerTool: jest.fn().mockResolvedValue({
            status: 'found',
            mcpServer: {
              id: 'mcp-server-id',
              label: 'Docs',
              applicationId: DOCS_APPLICATION_ID,
            },
            tool: {
              name: 'search_docs',
              annotations: { readOnlyHint: true },
            },
          }),
          callTool,
        },
      },
      {
        provide: ApplicationAccessService,
        useValue: {
          findUnauthorizedApplicationIdsForUserWorkspace: jest
            .fn()
            .mockResolvedValue(unauthorizedApplicationIds),
        },
      },
    ],
  }).compile();

  const testTool = () =>
    testingModule.get(McpToolStepTestService).testTool({
      mcpServerId: 'mcp-server-id',
      toolName: 'search_docs',
      toolArguments: {},
      isDestructiveToolConfirmed: false,
      workspace: {
        id: 'workspace-id',
        workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
      },
      workflowApplication: {
        id: WORKSPACE_CUSTOM_APPLICATION_ID,
        name: 'Custom',
      } as FlatApplication,
      userWorkspaceId: 'user-workspace-id',
    });

  return { testTool, callTool };
};

describe('McpToolStepTestService', () => {
  it('refuses to test a tool whose app the member is not allowed', async () => {
    const { testTool, callTool } = await setup({
      unauthorizedApplicationIds: [DOCS_APPLICATION_ID],
    });

    await expect(testTool()).rejects.toThrow(
      'requires access to its application',
    );
    expect(callTool).not.toHaveBeenCalled();
  });

  it('tests a tool whose app the member is allowed', async () => {
    const { testTool, callTool } = await setup({
      unauthorizedApplicationIds: [],
    });

    await testTool();

    expect(callTool).toHaveBeenCalledTimes(1);
  });
});
