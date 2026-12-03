import { assertUnreachable } from 'twenty-shared/utils';

import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UserInputError,
} from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import {
  WorkspaceException,
  WorkspaceExceptionCode,
} from 'src/engine/core-modules/workspace/workspace.exception';

export const workspaceGraphqlApiExceptionHandler = (error: Error) => {
  if (error instanceof WorkspaceException) {
    switch (error.code) {
      case WorkspaceExceptionCode.SUBDOMAIN_NOT_FOUND:
      case WorkspaceExceptionCode.WORKSPACE_NOT_FOUND:
      case WorkspaceExceptionCode.CUSTOM_DOMAIN_NOT_FOUND:
        throw new NotFoundError(error);
      case WorkspaceExceptionCode.DOMAIN_ALREADY_TAKEN:
      case WorkspaceExceptionCode.SUBDOMAIN_ALREADY_TAKEN:
      case WorkspaceExceptionCode.SUBDOMAIN_NOT_VALID:
      case WorkspaceExceptionCode.APPLICATION_UNINSTALL_IN_PROGRESS:
      case WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_IN_PROGRESS:
        throw new ConflictError(error);
      case WorkspaceExceptionCode.ENVIRONMENT_VAR_NOT_ENABLED:
      case WorkspaceExceptionCode.WORKSPACE_CUSTOM_DOMAIN_DISABLED:
      case WorkspaceExceptionCode.EVENT_LOG_RETENTION_DISABLED:
      case WorkspaceExceptionCode.WORKSPACE_TYPE_CONVERSION_NOT_ELIGIBLE:
        throw new ForbiddenError(error);
      case WorkspaceExceptionCode.IFRAME_ORIGIN_LIMIT_EXCEEDED:
      case WorkspaceExceptionCode.IFRAME_MEDIA_PERMISSION_ORIGIN_NOT_VALID:
      case WorkspaceExceptionCode.IFRAME_MEDIA_PERMISSIONS_POLICY_TOO_LARGE:
      case WorkspaceExceptionCode.AI_MODEL_PIN_NOT_VALID:
      case WorkspaceExceptionCode.AI_CHAT_ASSISTANT_PROFILE_NOT_VALID:
        throw new UserInputError(error);
      default: {
        return assertUnreachable(error.code);
      }
    }
  }

  throw error;
};
