import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxRecentThreadsRefreshRequestIdState = createAtomState<number>({
  key: 'inboxRecentThreadsRefreshRequestIdState',
  defaultValue: 0,
});
