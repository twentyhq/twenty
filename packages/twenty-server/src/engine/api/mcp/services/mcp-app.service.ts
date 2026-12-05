import { Injectable } from '@nestjs/common';

import {
  type ListResourceTemplatesResult,
  type ReadResourceResult,
  ResourceNotFoundError,
} from '@modelcontextprotocol/server';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { MCP_APP_RESOURCE_MIME_TYPE } from 'src/engine/api/mcp/constants/mcp-app-resource-mime-type.constant';
import { type McpCoreQueryContext } from 'src/engine/api/mcp/types/mcp-core-query-context.type';
import { buildFrontComponentMcpAppResourceContents } from 'src/engine/api/mcp/utils/build-front-component-mcp-app-resource-contents.util';
import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { FrontComponentService } from 'src/engine/metadata-modules/front-component/front-component.service';
import { FRONT_COMPONENT_MCP_APP_RESOURCE_URI_TEMPLATE } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-resource-uri-template.constant';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { parseFrontComponentMcpAppResourceUri } from 'src/engine/metadata-modules/front-component/mcp-app/utils/parse-front-component-mcp-app-resource-uri.util';

@Injectable()
export class McpAppService {
  constructor(
    private readonly frontComponentService: FrontComponentService,
    private readonly frontComponentMcpAppService: FrontComponentMcpAppService,
    private readonly featureFlagService: FeatureFlagService,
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
    context: Pick<McpCoreQueryContext, 'workspace' | 'application'>;
  }): Promise<ReadResourceResult> {
    if (!(await this.isEnabled(context.workspace.id))) {
      throw new ResourceNotFoundError(uri);
    }

    const parsedUri = parseFrontComponentMcpAppResourceUri(uri);

    const frontComponent = isDefined(parsedUri)
      ? await this.frontComponentService.findById(
          parsedUri.frontComponentId,
          context.workspace.id,
        )
      : null;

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

    return { contents: [buildFrontComponentMcpAppResourceContents(document)] };
  }

  private isEnabled(workspaceId: string): Promise<boolean> {
    return this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_MCP_APPS_ENABLED,
      workspaceId,
    );
  }
}
