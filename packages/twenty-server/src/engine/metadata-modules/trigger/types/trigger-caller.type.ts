import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';

export type TriggerCaller = {
  workspaceId: string;
  authContext: WorkspaceAuthContext | undefined;
  callingApplication: FlatApplication | undefined;
};
