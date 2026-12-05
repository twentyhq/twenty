import { Injectable } from '@nestjs/common';

import {
  type ListResourceTemplatesResult,
  type ReadResourceResult,
  ResourceNotFoundError,
} from '@modelcontextprotocol/server';
import { FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { MCP_APP_LEGACY_RESOURCE_URI_META_KEY } from 'src/engine/api/mcp/constants/mcp-app-legacy-resource-uri-meta-key.constant';
import { MCP_APP_RESOURCE_MIME_TYPE } from 'src/engine/api/mcp/constants/mcp-app-resource-mime-type.constant';
import {
  McpException,
  McpExceptionCode,
} from 'src/engine/api/mcp/exceptions/mcp.exception';
import { createGetFrontComponentSessionTool } from 'src/engine/api/mcp/tools/get-front-component-session.tool';
import { type McpAppToolMeta } from 'src/engine/api/mcp/types/mcp-app-tool-meta.type';
import { type McpCoreQueryContext } from 'src/engine/api/mcp/types/mcp-core-query-context.type';
import { type McpToolSet } from 'src/engine/api/mcp/types/mcp-tool-set.type';
import { buildFrontComponentMcpAppResourceContents } from 'src/engine/api/mcp/utils/build-front-component-mcp-app-resource-contents.util';
import { canOpenFrontComponentMcpAppSession } from 'src/engine/api/mcp/utils/can-open-front-component-mcp-app-session.util';
import { getMcpToolAnnotations } from 'src/engine/api/mcp/utils/get-mcp-tool-annotations.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_TEMPLATE } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-template.constant';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { parseFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/parse-front-component-mcp-app-resource-uri.util';

type FrontComponentCaller = {
  workspaceId: string;
  callingApplication: FlatApplication | undefined;
  workspaceCustomApplicationId: string | undefined;
};

@Injectable()
export class McpAppService {
  constructor(
    private readonly frontComponentService: FrontComponentService,
    private readonly frontComponentMcpAppService: FrontComponentMcpAppService,
  ) {}

  listResourceTemplates(): ListResourceTemplatesResult {
    return {
      resourceTemplates: [
        {
          uriTemplate: FRONT_COMPONENT_MCP_APP_RESOURCE_URI_TEMPLATE,
          name: 'front-component',
          title: 'Front component',
          description:
            'A Twenty front component, served as an MCP App for the tools that display it',
          mimeType: MCP_APP_RESOURCE_MIME_TYPE,
        },
      ],
    };
  }

  async readResource({
    uri,
    context,
  }: {
    uri: string;
    context: McpCoreQueryContext;
  }): Promise<ReadResourceResult> {
    const parsedUri = parseFrontComponentMcpAppResourceUri(uri);

    const frontComponent = isDefined(parsedUri)
      ? await this.findDisplayableFrontComponent({
          frontComponentId: parsedUri.frontComponentId,
          caller: {
            workspaceId: context.workspace.id,
            callingApplication: context.application,
            workspaceCustomApplicationId:
              context.workspace.workspaceCustomApplicationId,
          },
        })
      : null;

    if (!isDefined(frontComponent)) {
      throw new ResourceNotFoundError(uri);
    }

    const document = await this.frontComponentMcpAppService.buildDocument({
      workspace: context.workspace,
      frontComponent,
    });

    return { contents: [buildFrontComponentMcpAppResourceContents(document)] };
  }

  // A view can only reach Twenty through a session, so callers that cannot open one get plain tools
  async buildToolMeta({
    frontComponentId,
    toolContext,
  }: {
    frontComponentId: string | undefined;
    toolContext: ToolContext;
  }): Promise<McpAppToolMeta | undefined> {
    if (
      !isDefined(frontComponentId) ||
      !canOpenFrontComponentMcpAppSession(toolContext.authContext)
    ) {
      return undefined;
    }

    const frontComponent = await this.findDisplayableFrontComponent({
      frontComponentId,
      caller: this.getToolCaller(toolContext),
    });

    if (!isDefined(frontComponent)) {
      return undefined;
    }

    const resourceUri = await this.frontComponentMcpAppService.buildResourceUri(
      { workspaceId: toolContext.workspaceId, frontComponent },
    );

    return {
      ui: { resourceUri },
      [MCP_APP_LEGACY_RESOURCE_URI_META_KEY]: resourceUri,
    };
  }

  buildSessionToolSet(toolContext: ToolContext): McpToolSet {
    const { authContext } = toolContext;

    if (!canOpenFrontComponentMcpAppSession(authContext)) {
      return {};
    }

    return {
      [FRONT_COMPONENT_MCP_APP_SESSION_TOOL_NAME]: {
        ...createGetFrontComponentSessionTool(async (frontComponentId) => {
          const frontComponent = await this.findDisplayableFrontComponent({
            frontComponentId,
            caller: this.getToolCaller(toolContext),
          });

          if (!isDefined(frontComponent)) {
            throw new McpException(
              `Front component "${frontComponentId}" not found`,
              McpExceptionCode.INVALID_PARAMS,
            );
          }

          return this.frontComponentMcpAppService.createSession({
            workspaceId: toolContext.workspaceId,
            frontComponent,
            userId: authContext.user.id,
            userWorkspaceId: authContext.userWorkspaceId,
          });
        }),
        annotations: getMcpToolAnnotations({ isReadOnly: true }),
        // Carries credentials, so hosts keep it away from the model
        _meta: { ui: { visibility: ['app'] } },
      },
    };
  }

  // An unreachable application's component is reported as missing, so its existence does not leak
  private async findDisplayableFrontComponent({
    frontComponentId,
    caller,
  }: {
    frontComponentId: string;
    caller: FrontComponentCaller;
  }): Promise<FrontComponentDTO | null> {
    const frontComponent = await this.frontComponentService.findById(
      frontComponentId,
      caller.workspaceId,
    );

    if (
      !isDefined(frontComponent) ||
      frontComponent.isHeadless ||
      !canCallerReachApplication({
        callingApplication: caller.callingApplication,
        applicationId: frontComponent.applicationId,
        operation: 'read',
        workspaceCustomApplicationId: caller.workspaceCustomApplicationId,
      })
    ) {
      return null;
    }

    return frontComponent;
  }

  private getToolCaller(toolContext: ToolContext): FrontComponentCaller {
    return {
      workspaceId: toolContext.workspaceId,
      callingApplication: toolContext.application,
      workspaceCustomApplicationId:
        toolContext.authContext?.workspace.workspaceCustomApplicationId,
    };
  }
}
