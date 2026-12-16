import { type Response } from 'supertest';

import {
  OAUTH_FLOW_COOKIE_NAMES,
  OAUTH_FLOW_SECURE_COOKIE_PREFIX,
} from 'src/engine/core-modules/auth/constants/oauth-flow-cookie-names.constant';

export const readFlowCookie = (
  response: Response,
  flow: keyof typeof OAUTH_FLOW_COOKIE_NAMES = 'appConnection',
): string | undefined => {
  const name = OAUTH_FLOW_COOKIE_NAMES[flow];
  const cookies: string[] = [response.headers['set-cookie'] ?? []].flat();

  return cookies
    .find((cookie) =>
      [name, `${OAUTH_FLOW_SECURE_COOKIE_PREFIX}${name}`].some((cookieName) =>
        cookie.startsWith(`${cookieName}=`),
      ),
    )
    ?.split(';')[0];
};
