import request from 'supertest';

const APPLE_WORKSPACE_ORIGIN = 'http://apple.localhost:3001';

const propagateOAuthCallback = (state: string) =>
  request(`http://localhost:${APP_PORT}`)
    .get('/auth/oauth-propagator/callback')
    .query({ state, code: 'authorization-code' });

describe('OAuth propagator callback', () => {
  it('should forward the code to a workspace url', async () => {
    const response = await propagateOAuthCallback(
      `${APPLE_WORKSPACE_ORIGIN}/settings/applications/callback`,
    ).expect(302);

    const location = new URL(response.headers.location);

    expect(`${location.origin}${location.pathname}`).toBe(
      `${APPLE_WORKSPACE_ORIGIN}/settings/applications/callback`,
    );
    expect(location.searchParams.get('code')).toBe('authorization-code');
  });

  it.each([
    'https://evil.example/callback',
    'https://apple.localhost/callback',
    'http://apple.localhost:4444/callback',
  ])('should not forward the code to %s', async (state) => {
    const response = await propagateOAuthCallback(state).expect(403);

    expect(response.headers.location).toBeUndefined();
  });
});
