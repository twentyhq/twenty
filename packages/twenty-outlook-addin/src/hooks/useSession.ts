import { useCallback, useEffect, useState } from 'react';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { type SessionState } from '../types/SessionState';
import { connectWorkspace } from '../utils/connectWorkspace';
import { getErrorMessage } from '../utils/getErrorMessage';
import { loadSignedInState } from '../utils/loadSignedInState';
import { forgetAddinChats } from '../utils/agent-chat/addinChatStore';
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

  const signOut = useCallback(async () => {
    const session = await readStoredSession();

    if (isDefined(session)) {
      // The chat list names the emails it was about, so it leaves the device with the session
      forgetAddinChats(session.issuer);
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
