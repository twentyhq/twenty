import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';
import { type User } from '~/generated-metadata/graphql';

export type CurrentUser = Pick<
  User,
  | 'id'
  | 'email'
  | 'supportUserHash'
  | 'canAccessFullAdminPanel'
  | 'canImpersonate'
  | 'canDeleteAccount'
  | 'onboardingStatus'
  | 'previousOnboardingStatus'
  | 'isWorkspaceCreator'
  | 'userVars'
  | 'firstName'
  | 'lastName'
  | 'hasPassword'
>;

export const currentUserState = createAtomState<CurrentUser | null>({
  key: 'currentUserState',
  defaultValue: null,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
