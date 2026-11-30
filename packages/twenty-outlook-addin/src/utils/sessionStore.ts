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

export const clearStoredSession = () => {
  localStorage.removeItem(SESSION_STORAGE_KEY);
};
