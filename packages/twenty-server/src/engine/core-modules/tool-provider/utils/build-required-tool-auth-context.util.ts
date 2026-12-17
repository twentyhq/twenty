import { isDefined } from 'twenty-shared/utils';

import {
  AuthException,
  AuthExceptionCode,
} from 'src/engine/core-modules/auth/auth.exception';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildUserAuthContext } from 'src/engine/core-modules/auth/utils/build-user-auth-context.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolAuthContextDependencies } from 'src/engine/core-modules/tool-provider/types/tool-auth-context-dependencies.type';
import { fromUserEntityToFlat } from 'src/engine/core-modules/user/utils/from-user-entity-to-flat.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

export const buildRequiredToolAuthContext = async ({
  context,
  userRepository,
  workspaceCacheService,
}: {
  context: ToolContext;
} & ToolAuthContextDependencies): Promise<WorkspaceAuthContext> => {
  if (!isDefined(context.userId) || !isDefined(context.userWorkspaceId)) {
    throw new AuthException(
      'userId and userWorkspaceId are required for database operations',
      AuthExceptionCode.UNAUTHENTICATED,
    );
  }

  const { flatWorkspaceMemberMaps } =
    await workspaceCacheService.getOrRecompute(context.workspaceId, [
      'flatWorkspaceMemberMaps',
    ]);

  // The identity arrives as separate fields, so verify the userWorkspace binds this user to this workspace, as token auth does.
  if (
    flatWorkspaceMemberMaps.userWorkspaceIdByUserId[context.userId] !==
    context.userWorkspaceId
  ) {
    throw new AuthException(
      'User workspace not found',
      AuthExceptionCode.UNAUTHENTICATED,
    );
  }

  const user = await userRepository.findOne({
    where: { id: context.userId },
  });

  if (!isDefined(user)) {
    throw new AuthException(
      'User not found',
      AuthExceptionCode.UNAUTHENTICATED,
    );
  }

  const workspaceMemberId = flatWorkspaceMemberMaps.idByUserId[user.id];

  const workspaceMember = isDefined(workspaceMemberId)
    ? await flatWorkspaceMemberMaps.records.get(workspaceMemberId)
    : undefined;

  if (
    !isDefined(workspaceMemberId) ||
    !isDefined(workspaceMember) ||
    workspaceMember.userId !== user.id ||
    isDefined(workspaceMember.deletedAt)
  ) {
    throw new AuthException(
      'Workspace member not found',
      AuthExceptionCode.UNAUTHENTICATED,
    );
  }

  return buildUserAuthContext({
    workspace: { id: context.workspaceId } as FlatWorkspace,
    userWorkspaceId: context.userWorkspaceId,
    user: fromUserEntityToFlat(user),
    workspaceMemberId,
    workspaceMember,
    userSessionVariant: 'standard',
    application: context.application,
    agentId: context.agentId,
  });
};
