import { Test } from '@nestjs/testing';

import { FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME } from 'twenty-shared/application';

import { McpAppService } from 'src/engine/api/mcp/services/mcp-app.service';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';

const FRONT_COMPONENT_ID = '20202020-0000-4000-8000-000000000001';
const RESOURCE_URI = `ui://front-components/${FRONT_COMPONENT_ID}`;
const workspace = { id: 'workspace-id' };

const memberAuthContext = {
  type: 'user',
  workspace,
  user: { id: 'user-id' },
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: 'workspace-member-id',
  workspaceMember: { id: 'workspace-member-id' },
  userSessionVariant: 'standard',
} as unknown as WorkspaceAuthContext;

const apiKeyAuthContext = {
  type: 'apiKey',
  workspace,
  apiKey: { id: 'api-key-id' },
} as unknown as WorkspaceAuthContext;

const buildToolContext = (authContext: WorkspaceAuthContext): ToolContext => ({
  workspaceId: workspace.id,
  authContext,
});

const buildFrontComponent = (
  overrides: Partial<FrontComponentDTO> = {},
): FrontComponentDTO =>
  ({
    id: FRONT_COMPONENT_ID,
    applicationId: 'application-id',
    isHeadless: false,
    ...overrides,
  }) as FrontComponentDTO;

describe('McpAppService', () => {
  let mcpAppService: McpAppService;
  let findById: jest.Mock;
  let createSession: jest.Mock;
  let isEnabled: jest.Mock;
  let resolveReachableApplications: jest.Mock;

  beforeEach(async () => {
    resolveReachableApplications = jest.fn().mockResolvedValue({ type: 'all' });
    isEnabled = jest.fn().mockResolvedValue(true);
    findById = jest.fn().mockResolvedValue(buildFrontComponent());
    createSession = jest.fn().mockResolvedValue({
      userId: 'user-id',
      applicationAccessToken: 'application-access-token',
      applicationVariables: {},
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        McpAppService,
        { provide: FrontComponentService, useValue: { findById } },
        {
          provide: FrontComponentMcpAppService,
          useValue: { createSession, isEnabled },
        },
        {
          provide: ApplicationAccessService,
          useValue: { resolveReachableApplications },
        },
      ],
    }).compile();

    mcpAppService = moduleRef.get(McpAppService);
  });

  describe('buildToolMeta', () => {
    it('should bind a tool to its front component resource', async () => {
      await expect(
        mcpAppService.buildToolMeta({
          frontComponentId: FRONT_COMPONENT_ID,
          toolContext: buildToolContext(memberAuthContext),
        }),
      ).resolves.toEqual({
        ui: { resourceUri: RESOURCE_URI },
        'ui/resourceUri': RESOURCE_URI,
      });
    });

    it('should not bind a headless front component', async () => {
      findById.mockResolvedValue(buildFrontComponent({ isHeadless: true }));

      await expect(
        mcpAppService.buildToolMeta({
          frontComponentId: FRONT_COMPONENT_ID,
          toolContext: buildToolContext(memberAuthContext),
        }),
      ).resolves.toBeUndefined();
    });

    it('should not bind tools for a caller that cannot open a session', async () => {
      await expect(
        mcpAppService.buildToolMeta({
          frontComponentId: FRONT_COMPONENT_ID,
          toolContext: buildToolContext(apiKeyAuthContext),
        }),
      ).resolves.toBeUndefined();
      expect(findById).not.toHaveBeenCalled();
    });

    it('should not bind tools while MCP Apps are off', async () => {
      isEnabled.mockResolvedValue(false);

      await expect(
        mcpAppService.buildToolMeta({
          frontComponentId: FRONT_COMPONENT_ID,
          toolContext: buildToolContext(memberAuthContext),
        }),
      ).resolves.toBeUndefined();
      expect(findById).not.toHaveBeenCalled();
    });
  });

  describe('buildSessionToolSet', () => {
    it('should offer the session tool to the app only', async () => {
      const toolSet = await mcpAppService.buildSessionToolSet(
        buildToolContext(memberAuthContext),
      );

      expect(toolSet[FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME]._meta).toEqual({
        ui: { visibility: ['app'] },
      });
    });

    it('should open a session as the calling member within its limits', async () => {
      const limits = [{ type: 'agent' as const, agentId: 'agent-id' }];
      const sessionTool = (
        await mcpAppService.buildSessionToolSet(
          buildToolContext({
            ...memberAuthContext,
            limits,
          } as WorkspaceAuthContext),
        )
      )[FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME];

      await sessionTool.execute?.(
        { frontComponentId: FRONT_COMPONENT_ID },
        { toolCallId: '1', messages: [], context: undefined },
      );

      expect(createSession).toHaveBeenCalledTimes(1);
      expect(createSession).toHaveBeenCalledWith({
        workspaceId: workspace.id,
        frontComponent: buildFrontComponent(),
        userId: 'user-id',
        userWorkspaceId: 'user-workspace-id',
        limits,
      });
    });

    it('should refuse a session for a headless front component', async () => {
      findById.mockResolvedValue(buildFrontComponent({ isHeadless: true }));

      const sessionTool = (
        await mcpAppService.buildSessionToolSet(
          buildToolContext(memberAuthContext),
        )
      )[FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME];

      await expect(
        sessionTool.execute?.(
          { frontComponentId: FRONT_COMPONENT_ID },
          { toolCallId: '1', messages: [], context: undefined },
        ),
      ).rejects.toThrow(`Front component "${FRONT_COMPONENT_ID}" not found`);
      expect(createSession).not.toHaveBeenCalled();
    });

    it("should refuse a session for an application the member's role does not allow", async () => {
      resolveReachableApplications.mockResolvedValue({
        type: 'some',
        applicationIds: new Set(),
      });

      const sessionTool = (
        await mcpAppService.buildSessionToolSet(
          buildToolContext(memberAuthContext),
        )
      )[FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME];

      await expect(
        sessionTool.execute?.(
          { frontComponentId: FRONT_COMPONENT_ID },
          { toolCallId: '1', messages: [], context: undefined },
        ),
      ).rejects.toThrow(`Front component "${FRONT_COMPONENT_ID}" not found`);
      expect(createSession).not.toHaveBeenCalled();
    });

    it('should not offer the session tool to an API key', async () => {
      await expect(
        mcpAppService.buildSessionToolSet(buildToolContext(apiKeyAuthContext)),
      ).resolves.toEqual({});
    });

    it('should not offer the session tool while MCP Apps are off', async () => {
      isEnabled.mockResolvedValue(false);

      await expect(
        mcpAppService.buildSessionToolSet(buildToolContext(memberAuthContext)),
      ).resolves.toEqual({});
    });
  });
});
