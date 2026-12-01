import { isDefined } from 'twenty-shared/utils';
import { SESSION_STORAGE_KEY } from '../constants/SESSION_STORAGE_KEY';
import { type Session } from '../types/Session';
import { sessionSchema } from '../validation-schemas/sessionSchema';

export const readStoredSession = (): Session | null => {
  try {
    const rawValue = localStorage.getItem(SESSION_STORAGE_KEY);

    if (!isDefined(rawValue)) {
      return null;
    }

    return sessionSchema.parse(JSON.parse(rawValue));
  } catch {
    return null;
  }
};

export const writeStoredSession = (session: Session) => {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
};

// Another pane may have signed out or connected again since this session was read
export const isStillStoredSession = (session: Session) =>
  readStoredSession()?.refreshToken === session.refreshToken;

export const clearStoredSession = () => {
  localStorage.removeItem(SESSION_STORAGE_KEY);
};
