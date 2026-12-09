import { STATUS_CODES } from 'node:http';

export const buildRefusalResponse = (statusCode: number): string =>
  [
    `HTTP/1.1 ${statusCode} ${STATUS_CODES[statusCode]}`,
    ...(statusCode === 407
      ? ['Proxy-Authenticate: Basic realm="twenty-egress-proxy"']
      : []),
    'Content-Length: 0',
    'Connection: close',
    '',
    '',
  ].join('\r\n');
