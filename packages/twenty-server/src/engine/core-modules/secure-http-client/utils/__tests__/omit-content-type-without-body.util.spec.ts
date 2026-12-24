import { buildAxiosFetch } from '@lifeomic/axios-fetch';
import axios from 'axios';

import { omitContentTypeWithoutBody } from 'src/engine/core-modules/secure-http-client/utils/omit-content-type-without-body.util';

const getSentHeaders = async (init?: RequestInit): Promise<Headers> => {
  let sentHeaders = new Headers();

  const client = axios.create({
    adapter: async (config) => {
      sentHeaders = new Headers(config.headers.toJSON(true));

      return { data: '', status: 200, statusText: 'OK', headers: {}, config };
    },
  });

  await buildAxiosFetch(client, omitContentTypeWithoutBody)(
    'https://example.com',
    init,
  );

  return sentHeaders;
};

describe('omitContentTypeWithoutBody', () => {
  it.each(['GET', 'POST', 'DELETE'])(
    'sends no content type on a %s without a body',
    async (method) => {
      const headers = await getSentHeaders({
        method,
        headers: { Authorization: 'Bearer token' },
      });

      expect(headers.get('content-type')).toBeNull();
      expect(headers.get('authorization')).toBe('Bearer token');
    },
  );

  it('sends no content type when called without options', async () => {
    expect((await getSentHeaders()).get('content-type')).toBeNull();
  });

  it.each<[string, HeadersInit]>([
    ['an object', { 'Content-Type': 'application/json' }],
    ['an array', [['CONTENT-TYPE', 'application/json']]],
    ['a Headers', new Headers({ 'content-type': 'application/json' })],
  ])(
    'keeps the content type set by the caller through %s',
    async (_description, headers) => {
      expect((await getSentHeaders({ headers })).get('content-type')).toBe(
        'application/json',
      );
    },
  );

  it('leaves a request with a body unchanged', async () => {
    const headers = await getSentHeaders({ method: 'POST', body: 'hello' });

    expect(headers.get('content-type')).toBe('text/plain;charset=UTF-8');
  });
});
