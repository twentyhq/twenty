import { type RawBodyRequest } from '@nestjs/common';
import { type Request } from 'express';
import { type LogicFunctionEvent } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { isObject, isString } from '@sniptt/guards';

import { type SERVER_ROUTE_FORWARDABLE_CREDENTIAL_HEADER_NAME } from 'src/engine/metadata-modules/logic-function/constants/server-route-forwardable-credential-header-name.constant';
import { isCredentialRequestHeaderName } from 'src/engine/metadata-modules/logic-function/utils/is-credential-request-header-name.util';

const normalizeHeaderValue = (
  headerValue: string | string[] | undefined,
): string | undefined =>
  Array.isArray(headerValue) ? headerValue.join(', ') : headerValue;

export const filterRequestHeaders = ({
  requestHeaders,
  forwardedRequestHeaders,
  forwardAllHeaders = false,
  forwardableCredentialHeaderName,
  identityAssertionHeaderName,
}: {
  requestHeaders: Request['headers'];
  forwardedRequestHeaders: string[];
  forwardAllHeaders?: boolean;
  forwardableCredentialHeaderName?: typeof SERVER_ROUTE_FORWARDABLE_CREDENTIAL_HEADER_NAME;
  identityAssertionHeaderName?: string;
}): Record<string, string | undefined> => {
  if (forwardAllHeaders) {
    const allHeaders: Record<string, string | undefined> = {};

    for (const [headerName, headerValue] of Object.entries(requestHeaders)) {
      if (
        !isDefined(headerValue) ||
        isCredentialRequestHeaderName({
          headerName,
          identityAssertionHeaderName,
        })
      ) {
        continue;
      }

      allHeaders[headerName] = normalizeHeaderValue(headerValue);
    }

    return allHeaders;
  }

  const lowercaseForwardedHeaders = forwardedRequestHeaders
    .map((headerName) => headerName.toLowerCase())
    .filter(
      (headerName) =>
        !isCredentialRequestHeaderName({
          headerName,
          identityAssertionHeaderName,
        }) || headerName === forwardableCredentialHeaderName,
    );

  const filteredHeaders: Record<string, string | undefined> = {};

  for (const headerName of lowercaseForwardedHeaders) {
    const headerValue = requestHeaders[headerName];

    if (isDefined(headerValue)) {
      filteredHeaders[headerName] = normalizeHeaderValue(headerValue);
    }
  }

  return filteredHeaders;
};

export const extractRawBody = (
  request: Pick<RawBodyRequest<Request>, 'rawBody'>,
): string | undefined => {
  const rawBody = request.rawBody;

  if (!isDefined(rawBody)) {
    return undefined;
  }

  return rawBody.toString('utf-8');
};

export const extractBody = (request: Pick<Request, 'body'>): object | null => {
  if (!isDefined(request.body)) {
    return null;
  }

  if (isObject(request.body) && !Buffer.isBuffer(request.body)) {
    return request.body;
  }

  const textBody = Buffer.isBuffer(request.body)
    ? request.body.toString('utf-8')
    : request.body;

  if (!isString(textBody)) {
    return { raw: String(textBody) };
  }

  try {
    return JSON.parse(textBody);
  } catch {
    return { raw: textBody };
  }
};

export const normalizeRequestParameters = (
  parameters: Record<string, unknown>,
): Record<string, string | undefined> => {
  const normalized: Record<string, string | undefined> = {};

  for (const [key, value] of Object.entries(parameters)) {
    if (value === undefined) {
      continue;
    }

    if (Array.isArray(value)) {
      const stringValues = value.filter(
        (v): v is string => typeof v === 'string',
      );

      normalized[key] = stringValues.join(',');
    } else if (typeof value === 'string') {
      normalized[key] = value;
    } else if (typeof value === 'object') {
      normalized[key] = JSON.stringify(value);
    }
  }

  return normalized;
};

export const buildLogicFunctionEvent = ({
  request,
  pathParameters,
  forwardedRequestHeaders,
  forwardAllHeaders = false,
  forwardableCredentialHeaderName,
  identityAssertionHeaderName,
  userWorkspaceId,
}: {
  request: Pick<
    RawBodyRequest<Request>,
    'headers' | 'query' | 'body' | 'method' | 'path' | 'rawBody'
  >;
  pathParameters: Record<string, string | string[] | undefined>;
  forwardedRequestHeaders: string[];
  forwardAllHeaders?: boolean;
  forwardableCredentialHeaderName?: typeof SERVER_ROUTE_FORWARDABLE_CREDENTIAL_HEADER_NAME;
  identityAssertionHeaderName?: string;
  userWorkspaceId: string | null;
}): LogicFunctionEvent => {
  const rawBody = extractRawBody(request);

  return {
    headers: filterRequestHeaders({
      requestHeaders: request.headers,
      forwardedRequestHeaders,
      forwardAllHeaders,
      forwardableCredentialHeaderName,
      identityAssertionHeaderName,
    }),
    queryStringParameters: normalizeRequestParameters(request.query),
    pathParameters: normalizeRequestParameters(pathParameters),
    body: extractBody(request),
    ...(isDefined(rawBody) ? { rawBody } : {}),
    isBase64Encoded: false,
    requestContext: {
      http: {
        method: request.method,
        path: request.path,
      },
    },
    userWorkspaceId,
  };
};
