import { ACCESS_TOKEN_EXPIRY_MARGIN_MS } from '../constants/ACCESS_TOKEN_EXPIRY_MARGIN_MS';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { type Session } from '../types/Session';
import { requestTokens } from './requestTokens';
import {
  clearStoredSession,
  readStoredSession,
  writeStoredSession,
} from './sessionStore';
import { isDefined } from 'twenty-shared/utils';

let inFlightRefresh: Promise<Session | null> | null = null;

const isRejectedRefreshToken = (error: unknown) =>
  error instanceof TwentyRequestError &&
  (error.status === 400 || error.status === 401);

// The person may sign out or connect again while a refresh is in flight: its result then belongs to no one
const isStillStoredSession = (session: Session) =>
  readStoredSession()?.refreshToken === session.refreshToken;

const refreshStoredSession = async (session: Session) => {
  try {
    const refreshedSession = await requestTokens({
      issuer: session.issuer,
      clientId: session.clientId,
      tokenEndpoint: session.tokenEndpoint,
      parameters: {
        grant_type: 'refresh_token',
        refresh_token: session.refreshToken,
      },
    });

    if (!isStillStoredSession(session)) {
      return readStoredSession();
    }

    writeStoredSession(refreshedSession);

    return refreshedSession;
  } catch (error) {
    if (!isRejectedRefreshToken(error)) {
      throw error;
    }

    if (!isStillStoredSession(session)) {
      return readStoredSession();
    }

    clearStoredSession();

    return null;
  }
};

// Refresh tokens rotate, so concurrent callers must share one refresh or all but one get signed out.
export const getFreshSession = async (): Promise<Session | null> => {
  const session = readStoredSession();

  if (!isDefined(session)) {
    return null;
  }

  if (session.expiresAt - ACCESS_TOKEN_EXPIRY_MARGIN_MS > Date.now()) {
    return session;
  }

  inFlightRefresh ??= refreshStoredSession(session).finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
};
