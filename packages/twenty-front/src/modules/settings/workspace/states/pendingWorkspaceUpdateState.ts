import { type CurrentWorkspaceUpdate } from '@/settings/workspace/types/CurrentWorkspaceUpdate';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const pendingWorkspaceUpdateState =
  createAtomState<CurrentWorkspaceUpdate | null>({
    key: 'pendingWorkspaceUpdateState',
    defaultValue: null,
  });
