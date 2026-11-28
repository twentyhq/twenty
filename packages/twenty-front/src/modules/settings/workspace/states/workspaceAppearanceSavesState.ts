import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const workspaceAppearanceSavesState = createAtomState<{
  pendingCount: number;
  lastSequence: number;
  confirmedSequenceByField: Partial<Record<keyof WorkspaceAppearance, number>>;
  confirmed: WorkspaceAppearance;
}>({
  key: 'workspaceAppearanceSavesState',
  defaultValue: {
    pendingCount: 0,
    lastSequence: 0,
    confirmedSequenceByField: {},
    confirmed: {},
  },
});
