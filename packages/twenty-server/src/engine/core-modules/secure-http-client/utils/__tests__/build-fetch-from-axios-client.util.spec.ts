import * as http from 'http';

import axios from 'axios';
import { isDefined } from 'twenty-shared/utils';

import { buildFetchFromAxiosClient } from 'src/engine/core-modules/secure-http-client/utils/build-fetch-from-axios-client.util';

const server = http.createServer((request, response) => {
  let body = '';

  request.on('data', (chunk) => (body += chunk));
  request.on('end', () => {
    switch (request.url) {
      case '/no-content':
        response.writeHead(204);
        response.end();
        break;
      case '/redirect':
        response.writeHead(302, { location: '/' });
        response.end();
        break;
      case '/not-found':
        response.writeHead(404);
        response.end('missing');
        break;
      default:
        response.setHeader('set-cookie', ['a=1', 'b=2']);
        response.end(
          JSON.stringify({
            method: request.method,
            contentType: request.headers['content-type'],
            authorization: request.headers.authorization,
            body,
          }),
        );
    }
  });
});

const readResponse = async (response: Response) => ({
  status: response.status,
  statusText: response.statusText,
  location: response.headers.get('location'),
  cookies: response.headers.getSetCookie(),
  body: await response.text(),
});

describe('buildFetchFromAxiosClient', () => {
  const axiosFetch = buildFetchFromAxiosClient(axios.create());
  let serverUrl: string;

  beforeAll(async () => {
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );

    const address = server.address();

    if (!isDefined(address) || typeof address === 'string') {
      throw new Error('Test server has no port');
    }

    serverUrl = `http://127.0.0.1:${address.port}`;
  });

  afterAll(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  });

  it.each<{ description: string; path?: string; init?: RequestInit }>([
    { description: 'a GET' },
    { description: 'a POST without a body', init: { method: 'POST' } },
    {
      description: 'a caller content type without a body',
      init: { headers: [['CONTENT-TYPE', 'application/json']] },
    },
    {
      description: 'a JSON body',
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
        body: '{ "id": 1 }',
      },
    },
    { description: 'a text body', init: { method: 'POST', body: 'hello' } },
    {
      description: 'a form body',
      init: { method: 'POST', body: new URLSearchParams({ a: '1' }) },
    },
    {
      description: 'a binary body',
      init: { method: 'PUT', body: new TextEncoder().encode('bytes') },
    },
    {
      description: 'a PROPFIND',
      init: { method: 'PROPFIND', body: '<propfind/>' },
    },
    {
      description: 'an empty response',
      path: '/no-content',
      init: { method: 'DELETE' },
    },
    { description: 'an HTTP error', path: '/not-found' },
    { description: 'a followed redirect', path: '/redirect' },
    {
      description: 'a manual redirect',
      path: '/redirect',
      init: { redirect: 'manual' },
    },
  ])('behaves like native fetch for $description', async ({ path, init }) => {
    const url = `${serverUrl}${path ?? '/'}`;

    expect(await readResponse(await axiosFetch(url, init))).toEqual(
      await readResponse(await fetch(url, init)),
    );
  });

  it('accepts a Request', async () => {
    const response = await axiosFetch(
      new Request(serverUrl, { method: 'POST', body: 'hello' }),
    );

    expect(await response.json()).toMatchObject({
      method: 'POST',
      body: 'hello',
    });
  });

  it('rejects when the server cannot be reached', async () => {
    await expect(axiosFetch('http://127.0.0.1:1')).rejects.toThrow();
  });
});
