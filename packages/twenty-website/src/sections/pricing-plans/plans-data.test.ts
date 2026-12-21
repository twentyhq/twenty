import { isDefined } from 'twenty-shared/utils';

import { PLANS_DATA } from './plans-data';

const readCheckoutSession = (href: string | undefined) => {
  const checkoutSession = new URL(href ?? '').searchParams.get(
    'billingCheckoutSession',
  );

  return isDefined(checkoutSession) ? JSON.parse(checkoutSession) : null;
};

describe('PLANS_DATA', () => {
  it('should start cloud signup on the Organization plan from its card', () => {
    expect(readCheckoutSession(PLANS_DATA.organization.cta.cloud.href)).toEqual(
      {
        plan: 'ORGANIZATION_V2',
        interval: 'Month',
        requirePaymentMethod: true,
      },
    );
  });

  it('should leave the plan to the app default from the Pro card', () => {
    expect(readCheckoutSession(PLANS_DATA.pro.cta.cloud.href)).toBeNull();
  });
});
