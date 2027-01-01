import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxRecentThreadIdsState = createAtomState<string[] | null>({
  key: 'inboxRecentThreadIdsState',
  defaultValue: null,
});
