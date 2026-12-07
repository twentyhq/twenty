import {
  Controller,
  Get,
  Param,
  Query,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';

import { Response } from 'express';

import { ApplicationRestApiExceptionFilter } from 'src/engine/core-modules/application/application-rest-api-exception.filter';
import {
  SDK_CLIENT_MODULE_CACHE_CONTROL,
  SDK_CLIENT_MODULE_NO_STORE_CACHE_CONTROL,
} from 'src/engine/core-modules/sdk-client/constants/sdk-client-module-cache-control';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { FrontComponentRestApiExceptionFilter } from 'src/engine/metadata-modules/front-component/filters/front-component-rest-api-exception.filter';
import {
  FrontComponentException,
  FrontComponentExceptionCode,
} from 'src/engine/metadata-modules/front-component/front-component.exception';
import { FRONT_COMPONENT_MCP_APP_MODULES_PATH } from 'src/engine/metadata-modules/front-component/mcp-app/constants/front-component-mcp-app-modules-path.constant';
import { FrontComponentMcpAppModuleTokenGuard } from 'src/engine/metadata-modules/front-component/mcp-app/guards/front-component-mcp-app-module-token.guard';
import { FrontComponentMcpAppService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app.service';
import { isFrontComponentMcpAppModuleFileName } from 'src/engine/metadata-modules/front-component/mcp-app/utils/is-front-component-mcp-app-module-file-name.util';

// MCP App hosts import these modules from their own sandbox origin, with no Twenty session, so the URL is the credential
@Controller(FRONT_COMPONENT_MCP_APP_MODULES_PATH)
@UseFilters(
  ApplicationRestApiExceptionFilter,
  FrontComponentRestApiExceptionFilter,
)
export class FrontComponentMcpAppModuleController {
  constructor(
    private readonly frontComponentMcpAppService: FrontComponentMcpAppService,
  ) {}

  @Get(':workspaceId/:frontComponentId/:version/:moduleFileName')
  @UseGuards(FrontComponentMcpAppModuleTokenGuard, NoPermissionGuard)
  async getModule(
    @Res() res: Response,
    @Param('workspaceId') workspaceId: string,
    @Param('frontComponentId') frontComponentId: string,
    @Param('version') version: string,
    @Param('moduleFileName') moduleFileName: string,
    @Query('token') token: string,
  ) {
    if (!isFrontComponentMcpAppModuleFileName(moduleFileName)) {
      throw new FrontComponentException(
        `Front component module "${moduleFileName}" not found`,
        FrontComponentExceptionCode.FRONT_COMPONENT_NOT_FOUND,
      );
    }

    const { moduleBuffer, isCurrentVersion } =
      await this.frontComponentMcpAppService.readModule({
        workspaceId,
        frontComponentId,
        version,
        token,
        moduleFileName,
      });

    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader(
      'Cache-Control',
      isCurrentVersion
        ? SDK_CLIENT_MODULE_CACHE_CONTROL
        : SDK_CLIENT_MODULE_NO_STORE_CACHE_CONTROL,
    );
    res.send(moduleBuffer);
  }
}
