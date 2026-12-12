import { type UserSessionVariant } from 'src/engine/core-modules/auth/types/user-session-variant.type';

export type ToolCallAnswer = {
  output: Record<string, unknown>;
  workspaceMemberId: string;
  applicationId: string | null;
  userSessionVariant: UserSessionVariant;
};
