import { getLogicFunctionServerRouteUrl } from '@/logic-functions/utils/getLogicFunctionServerRouteUrl';

describe('getLogicFunctionServerRouteUrl', () => {
  it('should build the server route url from the application registration and the function universal identifier', () => {
    expect(
      getLogicFunctionServerRouteUrl({
        serverBaseUrl: 'https://api.twenty.com/',
        applicationRegistrationId: 'b31aeef5-24c6-46d2-97bc-88eceb6a24d5',
        logicFunctionUniversalIdentifier:
          'f0963829-6937-4777-aa8b-9e7e78e591f8',
      }),
    ).toBe(
      'https://api.twenty.com/webhooks/server/b31aeef5-24c6-46d2-97bc-88eceb6a24d5/f0963829-6937-4777-aa8b-9e7e78e591f8',
    );
  });
});
