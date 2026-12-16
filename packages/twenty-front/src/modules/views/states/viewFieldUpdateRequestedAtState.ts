import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const viewFieldUpdateRequestedAtState = createAtomState<
  Record<string, number>
>({
  key: 'viewFieldUpdateRequestedAtState',
  defaultValue: {},
});
