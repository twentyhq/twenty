import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';

export type WorkspaceMemberIdentity = Pick<
  FlatWorkspaceMember,
  'id' | 'userId' | 'deletedAt'
>;

export type FlatWorkspaceMemberMaps = {
  byId: Partial<Record<string, WorkspaceMemberIdentity>>;
  idByUserId: Partial<Record<string, string>>;
  idByUserWorkspaceId: Partial<Record<string, string>>;
  userWorkspaceIdByUserId: Partial<Record<string, string>>;
};
