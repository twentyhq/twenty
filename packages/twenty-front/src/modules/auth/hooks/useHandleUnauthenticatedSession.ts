import { useStore } from 'jotai';
import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';

import { ONGOING_USER_CREATION_PATHS } from '@/auth/constants/OngoingUserCreationPaths';
import { returnToPathState } from '@/auth/states/returnToPathState';
import { isValidReturnToPath } from '@/auth/utils/isValidReturnToPath';
import { resetSessionStates } from '@/auth/utils/resetSessionStates';
import { isMatchingLocation } from '~/utils/isMatchingLocation';

export const useHandleUnauthenticatedSession = () => {
  const store = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  // oxlint-disable-next-line twenty/no-state-useref
  const locationRef = useRef(location);
  locationRef.current = location;

  const handleUnauthenticatedSession = useCallback(() => {
    resetSessionStates(store);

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
