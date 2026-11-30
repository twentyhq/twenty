import { isDefined } from 'twenty-shared/utils';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { type SessionState } from '../types/SessionState';
import { fetchCurrentWorkspace } from './fetchCurrentWorkspace';
import { getErrorMessage } from './getErrorMessage';
import { getFreshSession } from './getFreshSession';
import { clearStoredSession } from './sessionStore';

export const loadSignedInState = async (): Promise<SessionState> => {
  try {
    const session = await getFreshSession();

    if (!isDefined(session)) {
      return { status: 'signed-out', errorMessage: null };
    }

    return {
      status: 'signed-in',
      workspace: await fetchCurrentWorkspace(session),
    };
  } catch (error) {
    if (error instanceof TwentyRequestError && error.status === 401) {
      clearStoredSession();
    }

    return { status: 'signed-out', errorMessage: getErrorMessage(error) };
  }
};
