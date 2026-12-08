import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxThreadViewCountsState = createAtomState<
  Record<string, number>
>({
  key: 'inboxThreadViewCountsState',
  defaultValue: {},
});
