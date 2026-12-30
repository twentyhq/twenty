import { isObject } from '@sniptt/guards';

import { defineLambdaSandboxHandler } from 'src/engine/core-modules/lambda-sandbox/utils/define-lambda-sandbox-handler.util';

const isDeniedByPermissionModel = (error: unknown) =>
  isObject(error) &&
  'cause' in error &&
  isObject(error.cause) &&
  'code' in error.cause &&
  error.cause.code === 'ERR_ACCESS_DENIED';

export const handler = defineLambdaSandboxHandler(
  async ({ message, urlToFetch }: { message: string; urlToFetch: string }) => ({
    message,
    networkOutcome: await fetch(urlToFetch).then(
      () => 'reached',
      (error: unknown) =>
        isDeniedByPermissionModel(error) ? 'denied' : 'unreachable',
    ),
  }),
);
