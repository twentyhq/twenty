import { useCallback, useEffect, useState } from 'react';

import { type SessionState } from '../types/SessionState';
import { connectWorkspace } from '../utils/connectWorkspace';
import { getErrorMessage } from '../utils/getErrorMessage';
import { loadSignedInState } from '../utils/loadSignedInState';
import { clearStoredSession } from '../utils/sessionStore';

export const useSession = () => {
  const [sessionState, setSessionState] = useState<SessionState>({
    status: 'restoring',
  });

  useEffect(() => {
    let isCurrent = true;

    void loadSignedInState().then((restoredState) => {
      if (isCurrent) {
        setSessionState(restoredState);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, []);

  const connect = useCallback(async (workspaceUrl: string) => {
    setSessionState({ status: 'connecting' });

    try {
      await connectWorkspace(workspaceUrl);
      setSessionState(await loadSignedInState());
    } catch (error) {
      setSessionState({
        status: 'signed-out',
        errorMessage: getErrorMessage(error),
      });
    }
  }, []);

  const signOut = useCallback(() => {
    clearStoredSession();
    setSessionState({ status: 'signed-out', errorMessage: null });
  }, []);

  return { sessionState, connect, signOut };
};
