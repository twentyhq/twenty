import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxDirectMessageUnreadMessageCountsState = createAtomState<
  Record<string, number>
>({
  key: 'inboxDirectMessageUnreadMessageCountsState',
  defaultValue: {},
});
