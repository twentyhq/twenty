import { ACCESS_TOKEN_EXPIRY_MARGIN_MS } from '../constants/ACCESS_TOKEN_EXPIRY_MARGIN_MS';
import { TwentyRequestError } from '../errors/TwentyRequestError';
import { type Session } from '../types/Session';
import { requestTokens } from './requestTokens';
import {
  clearStoredSession,
  isStillStoredSession,
  readStoredSession,
  writeStoredSession,
} from './sessionStore';
import { isDefined } from 'twenty-shared/utils';

let inFlightRefresh: Promise<Session | null> | null = null;

const isRejectedRefreshToken = (error: unknown) =>
  error instanceof TwentyRequestError &&
  (error.status === 400 || error.status === 401);

const refreshStoredSession = async (session: Session) => {
  try {
    const refreshedSession = await requestTokens({
      issuer: session.issuer,
      clientId: session.clientId,
      tokenEndpoint: session.tokenEndpoint,
      revocationEndpoint: session.revocationEndpoint,
      parameters: {
        grant_type: 'refresh_token',
        refresh_token: session.refreshToken,
      },
    });

    if (!(await isStillStoredSession(session))) {
      return readStoredSession();
    }

    await writeStoredSession(refreshedSession);

    return refreshedSession;
  } catch (error) {
    if (!isRejectedRefreshToken(error)) {
      throw error;
    }

    if (!(await isStillStoredSession(session))) {
      return readStoredSession();
    }

    clearStoredSession();

    return null;
  }
};

// Concurrent callers share one refresh so the pane sends a single token request and stores one rotated token
export const getFreshSession = async (): Promise<Session | null> => {
  const session = await readStoredSession();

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
