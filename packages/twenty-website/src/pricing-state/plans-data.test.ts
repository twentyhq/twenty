import { isDefined } from 'twenty-shared/utils';

import { PLANS_DATA } from './plans-data';

const readCheckoutSession = (href: string | undefined) => {
  const checkoutSession = new URL(href ?? '').searchParams.get(
    'billingCheckoutSession',
  );

  return isDefined(checkoutSession) ? JSON.parse(checkoutSession) : null;
};

describe('PLANS_DATA', () => {
  it.each([
    ['pro', 'PRO_V2'],
    ['organization', 'ORGANIZATION_V3'],
    ['enterprise', 'ENTERPRISE_V2'],
  ] as const)(
    'should start cloud signup from the %s card on %s',
    (tierId, plan) => {
      expect(readCheckoutSession(PLANS_DATA[tierId].ctaHref.cloud)).toEqual({
        plan,
        interval: 'Month',
        requirePaymentMethod: true,
      });
    },
  );
});
