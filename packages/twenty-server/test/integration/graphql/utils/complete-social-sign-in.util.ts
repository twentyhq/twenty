import request from 'supertest';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

export const completeSocialSignIn = async ({
  provider,
  state,
}: {
  provider: 'google' | 'microsoft';
  state: Record<string, string>;
}) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .get(`/auth/${provider}/redirect`)
    .query({
      code: 'mock-authorization-code',
      state: JSON.stringify(state),
    });

  const location = response.headers.location;

  assertIsDefinedOrThrow(location);

  return location;
};
