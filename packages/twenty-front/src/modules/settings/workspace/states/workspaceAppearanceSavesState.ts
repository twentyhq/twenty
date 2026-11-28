import { type CurrentWorkspace } from '@/auth/states/currentWorkspaceState';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export type WorkspaceAppearance = Partial<
  Pick<CurrentWorkspace, 'accentColor' | 'uiScale'>
>;

export const workspaceAppearanceSavesState = createAtomState<{
  pendingCount: number;
  confirmed: WorkspaceAppearance;
}>({
  key: 'workspaceAppearanceSavesState',
  defaultValue: { pendingCount: 0, confirmed: {} },
});
