import { i18n } from '../shared/i18n';
import { type Session } from '../types/Session';
import { getFreshSession } from './getFreshSession';

export const requireFreshSession = async (): Promise<Session> => {
  const session = await getFreshSession();

  if (session === null) {
    throw new Error(
      i18n._('Your Twenty session has ended. Sign out and connect again.'),
    );
  }

  return session;
};
