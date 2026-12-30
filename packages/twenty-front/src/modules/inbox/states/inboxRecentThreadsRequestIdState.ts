import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxRecentThreadsRequestIdState = createAtomState<number>({
  key: 'inboxRecentThreadsRequestIdState',
  defaultValue: 0,
});
