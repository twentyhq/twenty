import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';

export type InboxMemberMessageActor = {
  workspaceId: string;
  workspaceMemberId: string;
  userWorkspaceId: string;
  applicationId?: string;
  limits?: AccessLimit[];
};
