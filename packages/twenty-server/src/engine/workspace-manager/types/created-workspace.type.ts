import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

export type CreatedWorkspace = {
  workspace: WorkspaceEntity;
  customApplicationUniversalIdentifier: string;
};
