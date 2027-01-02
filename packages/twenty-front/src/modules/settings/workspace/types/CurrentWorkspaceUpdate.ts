import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { type UpdateWorkspaceInput } from '~/generated-metadata/graphql';

export type CurrentWorkspaceUpdate = Partial<
  Pick<CurrentWorkspace, keyof CurrentWorkspace & keyof UpdateWorkspaceInput>
>;
