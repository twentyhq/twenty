import { Injectable } from '@nestjs/common';

import {
  type ListResourceTemplatesResult,
  type ReadResourceResult,
  ResourceNotFoundError,
} from '@modelcontextprotocol/server';
import { isDefined } from 'twenty-shared/utils';

import { MCP_APP_RESOURCE_MIME_TYPE } from 'src/engine/api/mcp/constants/mcp-app-resource-mime-type.constant';
import { type McpAppResourceMeta } from 'src/engine/api/mcp/types/mcp-app-resource-meta.type';
import { type McpCoreQueryContext } from 'src/engine/api/mcp/types/mcp-core-query-context.type';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-prefix.constant';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { parseFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/parse-front-component-mcp-app-resource-uri.util';

@Injectable()
export class McpAppService {
  constructor(
    private readonly frontComponentService: FrontComponentService,
    private readonly frontComponentMcpAppService: FrontComponentMcpAppService,
  ) {}

  async listResourceTemplates(
    workspaceId: string,
  ): Promise<ListResourceTemplatesResult> {
    if (!(await this.isEnabled(workspaceId))) {
      return { resourceTemplates: [] };
    }

    return {
      resourceTemplates: [
        {
          uriTemplate: `${FRONT_COMPONENT_MCP_APP_RESOURCE_URI_PREFIX}{frontComponentId}`,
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
    context: Pick<McpCoreQueryContext, 'workspace' | 'application'>;
  }): Promise<ReadResourceResult> {
    if (!(await this.isEnabled(context.workspace.id))) {
      throw new ResourceNotFoundError(uri);
    }

    const parsedUri = parseFrontComponentMcpAppResourceUri(uri);

    if (!isDefined(parsedUri)) {
      throw new ResourceNotFoundError(uri);
    }

    const frontComponent = await this.frontComponentService.findById(
      parsedUri.frontComponentId,
      context.workspace.id,
    );

    // An unreachable application's component is reported as missing, so its existence does not leak
    if (
      !isDefined(frontComponent) ||
      !canCallerReachApplication({
        callingApplication: context.application,
        applicationId: frontComponent.applicationId,
        operation: 'read',
        workspaceCustomApplicationId:
          context.workspace.workspaceCustomApplicationId,
      })
    ) {
      throw new ResourceNotFoundError(uri);
    }

    const document = await this.frontComponentMcpAppService.buildDocument({
      workspace: context.workspace,
      frontComponent,
    });

    return {
      contents: [
        {
          uri: document.uri,
          mimeType: MCP_APP_RESOURCE_MIME_TYPE,
          text: document.html,
          _meta: {
            ui: {
              csp: {
                connectDomains: document.connectDomains,
                resourceDomains: document.resourceDomains,
              },
              // Front components can call copyToClipboard
              permissions: { clipboardWrite: {} },
              prefersBorder: true,
            },
          } satisfies McpAppResourceMeta,
        },
      ],
    };
  }

  private isEnabled(workspaceId: string): Promise<boolean> {
    return this.frontComponentMcpAppService.isEnabled(workspaceId);
  }
}
