import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const workspaceAppearanceSavesState = createAtomState<{
  pendingCount: number;
  lastSequence: number;
  confirmedSequence: number;
  confirmed: WorkspaceAppearance;
}>({
  key: 'workspaceAppearanceSavesState',
  defaultValue: {
    pendingCount: 0,
    lastSequence: 0,
    confirmedSequence: 0,
    confirmed: {},
  },
});
