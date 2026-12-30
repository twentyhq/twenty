import {
  type ApiKeyWorkspaceAuthContext,
  type ApplicationWorkspaceAuthContext,
  type UserWorkspaceAuthContext,
} from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';

export const toCallerAuthority = (
  authContext:
    | UserWorkspaceAuthContext
    | ApiKeyWorkspaceAuthContext
    | ApplicationWorkspaceAuthContext,
): RunAuthority => {
  switch (authContext.type) {
    case 'user':
      return {
        type: 'workspaceMember',
        workspaceMemberId: authContext.workspaceMemberId,
      };
    case 'apiKey':
      return { type: 'apiKey', apiKeyId: authContext.apiKey.id };
    case 'application':
      return { type: 'application' };
  }
};
