import { isDefined } from 'twenty-shared/utils';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { i18n } from '../shared/i18n';
import { type SessionState } from '../types/SessionState';
import { fetchCurrentWorkspace } from './fetchCurrentWorkspace';
import { getErrorMessage } from './getErrorMessage';
import { getFreshSession } from './getFreshSession';
import { type Session } from '../types/Session';
import {
  clearStoredSession,
  isStillStoredSession,
  readStoredSession,
} from './sessionStore';

const getSessionEndedMessage = () =>
  i18n._('Your Twenty session has ended. Connect again.');

export const loadSignedInState = async (): Promise<SessionState> => {
  let session: Session | null = null;

  try {
    const hadStoredSession = isDefined(await readStoredSession());

    session = await getFreshSession();

    // A stored session that comes back empty was refused at refresh, so the person is told why
    if (!isDefined(session)) {
      return {
        status: 'signed-out',
        errorMessage: hadStoredSession ? getSessionEndedMessage() : null,
      };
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
      (await isStillStoredSession(session))
    ) {
      clearStoredSession();
    }

    if (error instanceof TwentyRequestError && error.status === 401) {
      return { status: 'signed-out', errorMessage: getSessionEndedMessage() };
    }

    return { status: 'signed-out', errorMessage: getErrorMessage(error) };
  }
};
