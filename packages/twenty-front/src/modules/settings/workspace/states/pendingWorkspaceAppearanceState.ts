import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingWorkspaceAppearanceState =
  createAtomState<WorkspaceAppearance | null>({
    key: 'pendingWorkspaceAppearanceState',
    defaultValue: null,
  });
