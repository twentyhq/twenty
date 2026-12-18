import { defineLambdaSandboxHandler } from 'src/engine/core-modules/lambda-sandbox/utils/define-lambda-sandbox-handler.util';

export const handler = defineLambdaSandboxHandler(
  async ({ message, urlToFetch }: { message: string; urlToFetch: string }) => ({
    message,
    networkOutcome: await fetch(urlToFetch).then(
      () => 'reached',
      () => 'blocked',
    ),
  }),
);
