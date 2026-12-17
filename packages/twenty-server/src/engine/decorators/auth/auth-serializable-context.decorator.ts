import { type ExecutionContext, createParamDecorator } from '@nestjs/common';

import { type RawAuthContext } from 'src/engine/core-modules/auth/types/raw-auth-context.type';
import { type SerializableAuthContext } from 'src/engine/core-modules/auth/types/serializable-auth-context.type';
import { getRequest } from 'src/utils/extract-request';

export const AuthSerializableContext = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SerializableAuthContext => {
    const request: RawAuthContext = getRequest(ctx);

    return {
      userId: request.user?.id,
      userWorkspaceId: request.userWorkspaceId,
      workspaceMemberId: request.workspaceMemberId,
      apiKeyId: request.apiKey?.id,
      applicationId: request.application?.id,
    };
  },
);
