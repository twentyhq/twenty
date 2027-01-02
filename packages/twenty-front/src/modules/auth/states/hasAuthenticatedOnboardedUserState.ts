import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const hasAuthenticatedOnboardedUserState = createAtomState<boolean>({
  key: 'hasAuthenticatedOnboardedUserState',
  defaultValue: false,
});
