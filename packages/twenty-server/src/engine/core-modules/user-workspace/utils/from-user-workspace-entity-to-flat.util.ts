import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { type FlatUserWorkspace } from 'src/engine/core-modules/user-workspace/types/flat-user-workspace.type';

export const fromUserWorkspaceEntityToFlat = (
  entity: UserWorkspaceEntity,
): FlatUserWorkspace => ({
  id: entity.id,
  workspaceId: entity.workspaceId,
  userId: entity.userId,
  locale: entity.locale,
  createdAt: entity.createdAt.toISOString(),
  updatedAt: entity.updatedAt.toISOString(),
  suspendedAt: entity.suspendedAt?.toISOString() ?? null,
  deletedAt: entity.deletedAt?.toISOString() ?? null,
});
