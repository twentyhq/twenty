import { isDefined } from 'twenty-shared/utils';
import { SessionEndedError } from '../errors/SessionEndedError';
import { i18n } from '../shared/i18n';
import { type Session } from '../types/Session';
import { getFreshSession } from './getFreshSession';

export const requireFreshSession = async (): Promise<Session> => {
  const session = await getFreshSession();

  if (!isDefined(session)) {
    throw new SessionEndedError(
      i18n._('Your Twenty session has ended. Sign out and connect again.'),
    );
  }

  return session;
};
