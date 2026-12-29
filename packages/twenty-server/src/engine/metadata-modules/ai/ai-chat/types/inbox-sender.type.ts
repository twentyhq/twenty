import { type AccessLimit } from 'src/engine/core-modules/auth/types/access-limit.schema';

export type InboxSender = {
  userWorkspaceId: string;
  applicationId: string | null;
  // absent on a sender recorded before limits were kept
  limits?: AccessLimit[];
};
