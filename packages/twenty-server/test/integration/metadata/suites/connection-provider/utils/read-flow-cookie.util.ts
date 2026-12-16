import { type Response } from 'supertest';

import {
  OAUTH_FLOW_COOKIE_NAMES,
  OAUTH_FLOW_SECURE_COOKIE_PREFIX,
} from 'src/engine/core-modules/auth/constants/oauth-flow-cookie-names.constant';

const FLOW_COOKIE_NAMES = Object.values(OAUTH_FLOW_COOKIE_NAMES).flatMap(
  (name) => [name, `${OAUTH_FLOW_SECURE_COOKIE_PREFIX}${name}`],
);

export const readFlowCookie = (response: Response): string | undefined => {
  const cookies: string[] = [response.headers['set-cookie'] ?? []].flat();

  return cookies
    .find((cookie) =>
      FLOW_COOKIE_NAMES.some((name) => cookie.startsWith(`${name}=`)),
    )
    ?.split(';')[0];
};
