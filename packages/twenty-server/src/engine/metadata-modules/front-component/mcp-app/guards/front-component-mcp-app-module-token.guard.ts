import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { type Request } from 'express';

import { FrontComponentMcpAppModuleTokenService } from 'src/engine/metadata-modules/front-component/mcp-app/services/front-component-mcp-app-module-token.service';

@Injectable()
export class FrontComponentMcpAppModuleTokenGuard implements CanActivate {
  constructor(
    private readonly frontComponentMcpAppModuleTokenService: FrontComponentMcpAppModuleTokenService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const { workspaceId, frontComponentId } = request.params;
    const token = request.query.token;

    return (
      isNonEmptyString(token) &&
      this.frontComponentMcpAppModuleTokenService.isTokenValid({
        workspaceId,
        frontComponentId,
        token,
      })
    );
  }
}
