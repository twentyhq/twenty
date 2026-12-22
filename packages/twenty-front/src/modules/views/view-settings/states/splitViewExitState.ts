import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const splitViewExitState = createAtomState<{
  onExit: () => void;
} | null>({
  key: 'splitViewExitState',
  defaultValue: null,
});
