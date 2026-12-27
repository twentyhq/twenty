import request from 'supertest';
import { assertIsDefinedOrThrow } from 'twenty-shared/utils';

export const completeGoogleSignIn = async (state: Record<string, string>) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .get('/auth/google/redirect')
    .query({
      code: 'mock-authorization-code',
      state: JSON.stringify(state),
    });

  const location = response.headers.location;

  assertIsDefinedOrThrow(location);

  return location;
};
