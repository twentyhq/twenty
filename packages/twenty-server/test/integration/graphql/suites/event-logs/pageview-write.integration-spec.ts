import process from 'process';

import {
  type ClickHouseClient,
  ClickHouseLogLevel,
  createClient,
} from '@clickhouse/client';
import request from 'supertest';

import { type PageviewProperties } from 'src/engine/core-modules/event-logs/emit/events/pageview/pageview';

describe('Page view write (integration)', () => {
  let clickHouseClient: ClickHouseClient;

  beforeAll(async () => {
    jest.useRealTimers();

    clickHouseClient = createClient({
      url: process.env.CLICKHOUSE_URL,
      log: { level: ClickHouseLogLevel.OFF },
    });

    await clickHouseClient.query({
      query: 'TRUNCATE TABLE pageview',
      format: 'JSONEachRow',
    });
  });

  afterAll(async () => {
    if (clickHouseClient) {
      await clickHouseClient.close();
    }
  });

  it('writes a pageview row to ClickHouse, even for a visitor who is not signed in', async () => {
    const response = await request(`http://localhost:${APP_PORT}`)
      .post('/metadata')
      .send({
        query: `
          mutation TrackAnalytics($name: String!, $properties: JSON) {
            trackAnalytics(type: PAGEVIEW, name: $name, properties: $properties) {
              success
            }
          }
        `,
        variables: { name: 'Sign in', properties: { pathname: '/welcome' } },
      });

    expect(response.status).toBe(200);
    expect(response.body.data.trackAnalytics.success).toBe(true);

    const queryResult = await clickHouseClient.query({
      query: `SELECT * FROM pageview WHERE name = 'Sign in'`,
      format: 'JSONEachRow',
    });

    const rows = await queryResult.json<{
      properties: PageviewProperties;
      workspaceId?: string;
      userId?: string;
    }>();

    expect(rows).toHaveLength(1);
    expect(rows[0].properties.pathname).toBe('/welcome');
    expect(rows[0].workspaceId ?? '').toBe('');
    expect(rows[0].userId ?? '').toBe('');
  });
});
