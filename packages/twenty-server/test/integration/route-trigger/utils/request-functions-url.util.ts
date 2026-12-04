import request from 'supertest';

export const requestFunctionsUrl = async (path: string) => {
  const response = await request(`http://localhost:${APP_PORT}`)
    .get(`/s${path}`)
    .set('Host', `apple.localhost:${APP_PORT}`);

  expect(response.status).toBe(200);

  return response.body.functionsUrl;
};
