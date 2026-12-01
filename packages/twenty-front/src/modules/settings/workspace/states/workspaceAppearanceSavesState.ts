import { type WorkspaceAppearance } from '@/settings/workspace/types/WorkspaceAppearance';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const workspaceAppearanceSavesState = createAtomState<{
  isSaving: boolean;
  queued: WorkspaceAppearance;
  confirmed: WorkspaceAppearance;
}>({
  key: 'workspaceAppearanceSavesState',
  defaultValue: {
    isSaving: false,
    queued: {},
    confirmed: {},
  },
});
