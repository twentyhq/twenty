import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const recordUpdatesBeingSavedCountState = createAtomState<number>({
  key: 'recordUpdatesBeingSavedCountState',
  defaultValue: 0,
});
