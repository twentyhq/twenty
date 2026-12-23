import { getLogicFunctionServerRouteUrl } from '@/logic-functions/utils/getLogicFunctionServerRouteUrl';

const APPLICATION_REGISTRATION_ID = '805ebff6-2ef9-466b-896c-3c7ac0ab11c0';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  '8816a47d-0056-4c81-8cce-b3416e2dd32a';

describe('getLogicFunctionServerRouteUrl', () => {
  it('builds the route on the server url', () => {
    expect(
      getLogicFunctionServerRouteUrl({
        serverUrl: 'https://api.twenty.com',
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
    ).toBe(
      `https://api.twenty.com/webhooks/server/${APPLICATION_REGISTRATION_ID}/${LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}`,
    );
  });

  it('ignores a trailing slash on the server url', () => {
    expect(
      getLogicFunctionServerRouteUrl({
        serverUrl: 'https://api.twenty.com/',
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
    ).toBe(
      `https://api.twenty.com/webhooks/server/${APPLICATION_REGISTRATION_ID}/${LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}`,
    );
  });

  it('keeps the base path of the server url', () => {
    expect(
      getLogicFunctionServerRouteUrl({
        serverUrl: 'https://twenty.example.com/api',
        applicationRegistrationId: APPLICATION_REGISTRATION_ID,
        logicFunctionUniversalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      }),
    ).toBe(
      `https://twenty.example.com/api/webhooks/server/${APPLICATION_REGISTRATION_ID}/${LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}`,
    );
  });
});
