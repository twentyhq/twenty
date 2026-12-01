import { useCallback, useEffect, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type SessionState } from '../types/SessionState';
import { connectWorkspace } from '../utils/connectWorkspace';
import { getErrorMessage } from '../utils/getErrorMessage';
import { loadSignedInState } from '../utils/loadSignedInState';
import { revokeSession } from '../utils/revokeSession';
import { clearStoredSession, readStoredSession } from '../utils/sessionStore';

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
    const session = readStoredSession();

    if (isDefined(session)) {
      // Signing out must not wait on the network, so a failed revoke is logged rather than shown
      void revokeSession(session).catch((error: unknown) => {
        console.warn(
          doNotTranslate('Twenty did not revoke the session'),
          error,
        );
      });
    }

    clearStoredSession();
    setSessionState({ status: 'signed-out', errorMessage: null });
  }, []);

  return { sessionState, connect, signOut };
};
