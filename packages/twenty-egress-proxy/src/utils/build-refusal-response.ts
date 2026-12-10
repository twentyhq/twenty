import { STATUS_CODES } from 'node:http';

import { buildRefusalHeaders } from './build-refusal-headers';

export const buildRefusalResponse = (statusCode: number): string =>
  [
    `HTTP/1.1 ${statusCode} ${STATUS_CODES[statusCode]}`,
    ...Object.entries(buildRefusalHeaders(statusCode)).map(
      ([name, value]) => `${name}: ${value}`,
    ),
    '',
    '',
  ].join('\r\n');
