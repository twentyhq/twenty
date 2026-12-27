import { SITE_URLS } from './site-urls';

const readCheckoutSession = (href: string) => {
  const checkoutSession = new URL(href).searchParams.get(
    'billingCheckoutSession',
  );

  return checkoutSession === null ? null : JSON.parse(checkoutSession);
};

describe('SITE_URLS', () => {
  it.each([
    ['appWelcomeProV2', 'PRO_V2'],
    ['appWelcomeOrganizationV2', 'ORGANIZATION_V2'],
    ['appWelcomeOrganizationV3', 'ORGANIZATION_V3'],
    ['appWelcomeEnterpriseV2', 'ENTERPRISE_V2'],
  ] as const)('should start signup from %s on %s', (siteUrlKey, plan) => {
    expect(readCheckoutSession(SITE_URLS[siteUrlKey])).toEqual({
      plan,
      interval: 'Month',
      requirePaymentMethod: true,
    });
  });

  it('should leave the plan to the app default from appWelcome', () => {
    expect(readCheckoutSession(SITE_URLS.appWelcome)).toBeNull();
  });
});
