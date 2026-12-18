import { defineIsolatedFunctionHandler } from 'src/engine/core-modules/isolated-function/utils/define-isolated-function-handler.util';

export const handler = defineIsolatedFunctionHandler(
  async ({ message, urlToFetch }: { message: string; urlToFetch: string }) => ({
    message,
    networkOutcome: await fetch(urlToFetch).then(
      () => 'reached',
      () => 'blocked',
    ),
  }),
);
