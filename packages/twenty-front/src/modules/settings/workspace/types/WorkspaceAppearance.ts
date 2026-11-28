import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';

export type WorkspaceAppearance = Partial<
  Pick<CurrentWorkspace, 'accentColor' | 'uiScale'>
>;
