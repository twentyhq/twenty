import { SESSION_STORAGE_KEY } from '../constants/SESSION_STORAGE_KEY';
import { type Session } from '../types/Session';
import { sessionSchema } from '../validation-schemas/sessionSchema';
import {
  readEncryptedItem,
  writeEncryptedItem,
} from './storage/encryptedStorage';

export const readStoredSession = async (): Promise<Session | null> => {
  const result = sessionSchema.safeParse(
    await readEncryptedItem(SESSION_STORAGE_KEY),
  );

  return result.success ? result.data : null;
};

export const writeStoredSession = (session: Session) =>
  writeEncryptedItem({ storageKey: SESSION_STORAGE_KEY, value: session });

// Another pane may have signed out or connected again since this session was read
export const isStillStoredSession = async (session: Session) =>
  (await readStoredSession())?.refreshToken === session.refreshToken;

export const clearStoredSession = () => {
  localStorage.removeItem(SESSION_STORAGE_KEY);
};
