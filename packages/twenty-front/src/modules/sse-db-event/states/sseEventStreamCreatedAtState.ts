import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const sseEventStreamCreatedAtState = createAtomState<number>({
  key: 'sseEventStreamCreatedAtState',
  defaultValue: 0,
});
