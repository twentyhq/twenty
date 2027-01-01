import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const inboxDefaultViewNavigationRequestIdState = createAtomState<number>(
  {
    key: 'inboxDefaultViewNavigationRequestIdState',
    defaultValue: 0,
  },
);
