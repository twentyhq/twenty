import { setupHttpResponseLogicFunctionApplication } from 'test/integration/route-trigger/utils/setup-http-response-logic-function-application.util';
import { HTTPMethod } from 'twenty-shared/types';
import { v4 as uuidv4 } from 'uuid';

const ECHO_FUNCTIONS_URL_HANDLER =
  'export const main = async () => ({ functionsUrl: process.env.TWENTY_FUNCTIONS_URL ?? null });\n';

export const setupEchoFunctionsUrlApplication = async ({
  name,
}: {
  name: string;
}) => {
  const path = `/functions-url-${uuidv4()}`;

  const application = await setupHttpResponseLogicFunctionApplication({
    name,
    handlerCode: ECHO_FUNCTIONS_URL_HANDLER,
    triggerSettings: {
      httpRouteTriggerSettings: {
        path,
        httpMethod: HTTPMethod.GET,
        isAuthRequired: false,
      },
    },
  });

  return { path, ...application };
};
