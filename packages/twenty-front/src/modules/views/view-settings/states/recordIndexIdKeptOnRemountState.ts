import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const recordIndexIdKeptOnRemountState = createAtomState<string | null>({
  key: 'recordIndexIdKeptOnRemountState',
  defaultValue: null,
});
