import { type Store } from 'jotai/vanilla/store';

import { currentUserState } from '@/auth/states/currentUserState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { clearSessionGeneration } from '@/auth/utils/clearSessionGeneration';

export const resetSessionStates = (store: Store): void => {
  clearSessionGeneration();
  store.set(isCookieAuthActiveState.atom, false);
  store.set(currentUserState.atom, null);
  store.set(currentWorkspaceMemberState.atom, null);
  store.set(currentWorkspaceState.atom, null);
  store.set(currentUserWorkspaceState.atom, null);
};
