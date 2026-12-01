import { isDefined } from 'twenty-shared/utils';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { type SessionState } from '../types/SessionState';
import { fetchCurrentWorkspace } from './fetchCurrentWorkspace';
import { getErrorMessage } from './getErrorMessage';
import { getFreshSession } from './getFreshSession';
import { type Session } from '../types/Session';
import { clearStoredSession, isStillStoredSession } from './sessionStore';

export const loadSignedInState = async (): Promise<SessionState> => {
  let session: Session | null = null;

  try {
    session = await getFreshSession();

    if (!isDefined(session)) {
      return { status: 'signed-out', errorMessage: null };
    }

    return {
      status: 'signed-in',
      workspace: await fetchCurrentWorkspace(session),
    };
  } catch (error) {
    if (
      error instanceof TwentyRequestError &&
      error.status === 401 &&
      isDefined(session) &&
      isStillStoredSession(session)
    ) {
      clearStoredSession();
    }

    return { status: 'signed-out', errorMessage: getErrorMessage(error) };
  }
};
