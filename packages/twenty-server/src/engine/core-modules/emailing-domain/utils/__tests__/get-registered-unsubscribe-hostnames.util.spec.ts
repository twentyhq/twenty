import { getRegisteredUnsubscribeHostnames } from 'src/engine/core-modules/emailing-domain/utils/get-registered-unsubscribe-hostnames.util';

describe('getRegisteredUnsubscribeHostnames', () => {
  it('keeps only hostnames registered with the DNS provider', () => {
    expect(
      getRegisteredUnsubscribeHostnames([
        {
          unsubscribeHostname: 'links.acme.com',
          unsubscribeHostnameId: 'custom-hostname-id',
        },
        { unsubscribeHostname: 'app.twenty.com', unsubscribeHostnameId: null },
        { unsubscribeHostname: null, unsubscribeHostnameId: null },
      ]),
    ).toEqual(['links.acme.com']);
  });
});
