import { type ORMWorkspaceContext } from 'src/engine/twenty-orm/storage/orm-workspace-context.storage';

export type ExecuteInWorkspaceContextOptions = {
  lite?: boolean;
  measureContextLoad?: (
    load: () => Promise<ORMWorkspaceContext>,
  ) => Promise<ORMWorkspaceContext>;
};
