import { useStore } from 'jotai';
import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { ONGOING_USER_CREATION_PATHS } from '@/auth/constants/OngoingUserCreationPaths';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { returnToPathState } from '@/auth/states/returnToPathState';
import { clearSessionGeneration } from '@/auth/utils/clearSessionGeneration';
import { isValidReturnToPath } from '@/auth/utils/isValidReturnToPath';
import { isMatchingLocation } from '~/utils/isMatchingLocation';

export const useHandleUnauthenticatedSession = () => {
  const store = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  // oxlint-disable-next-line twenty/no-state-useref
  const locationRef = useRef(location);
  locationRef.current = location;

  const handleUnauthenticatedSession = useCallback(() => {
    clearSessionGeneration();
    store.set(isCookieAuthActiveState.atom, false);
    store.set(currentUserState.atom, null);
    store.set(currentWorkspaceMemberState.atom, null);
    store.set(currentWorkspaceState.atom, null);
    store.set(currentUserWorkspaceState.atom, null);

    if (
      [...ONGOING_USER_CREATION_PATHS, AppPath.ResetPassword].some((path) =>
        isMatchingLocation(locationRef.current, path),
      )
    ) {
      return;
    }

    const path = `${locationRef.current.pathname}${locationRef.current.search}${locationRef.current.hash}`;

    if (isValidReturnToPath(path)) {
      store.set(returnToPathState.atom, path);
    }

    navigate(AppPath.SignInUp);
  }, [navigate, store]);

  return { handleUnauthenticatedSession };
};
