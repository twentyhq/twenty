import request from 'supertest';

export const findWebPushVapidPublicKey = async (): Promise<string> =>
  (
    await request(`http://localhost:${APP_PORT}`)
      .get('/client-config')
      .expect(200)
  ).body.webPushVapidPublicKey;
