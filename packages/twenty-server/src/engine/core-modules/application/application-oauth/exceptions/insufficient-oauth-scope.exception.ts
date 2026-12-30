import { ForbiddenException } from '@nestjs/common';

// An HTTP exception, so every REST filter and the GraphQL middleware answer 403
export class InsufficientOAuthScopeException extends ForbiddenException {
  constructor() {
    super('The scopes granted to this application do not cover this request');
  }
}
