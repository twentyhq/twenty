import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { type Request, type Response } from 'express';

import { ALL_OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { buildOAuthChallenge } from 'src/engine/core-modules/application/application-oauth/utils/build-oauth-challenge.util';
import { JwtAuthGuard } from 'src/engine/guards/jwt-auth.guard';

// RFC 9728 / MCP authorization spec: a 401 carries a WWW-Authenticate header
// pointing to the Protected Resource Metadata, so the client discovers the
// resource identifier. The `scope` parameter tells it which scopes to request.
@Injectable()
export class OAuthBearerGuard implements CanActivate {
  constructor(private readonly jwtAuthGuard: JwtAuthGuard) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isAuthenticated = await this.jwtAuthGuard.canActivate(context);

    if (!isAuthenticated) {
      const request = context.switchToHttp().getRequest<Request>();

      // Set the header on the response before throwing, because exception
      // filters may not preserve custom headers from the exception payload.
      const response = context.switchToHttp().getResponse<Response>();

      response.setHeader(
        'WWW-Authenticate',
        buildOAuthChallenge({ request, scopes: ALL_OAUTH_SCOPES }),
      );

      throw new UnauthorizedException();
    }

    return true;
  }
}
