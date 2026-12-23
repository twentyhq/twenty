/* @license Enterprise */

import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { collectDeclaredApplicationPrices } from 'src/engine/core-modules/billing/utils/collect-declared-application-prices.util';
import { countApplicationPriceUnits } from 'src/engine/core-modules/billing/utils/count-application-price-units.util';

const counts = { workspaceMemberCount: 7, connectedAccountCount: 3 };

describe('countApplicationPriceUnits', () => {
  it('counts one unit for a flat price', () => {
    expect(countApplicationPriceUnits({ price: {}, ...counts })).toBe(1);
  });

  it('counts each member for a price per workspace member', () => {
    expect(
      countApplicationPriceUnits({
        price: { per: 'WORKSPACE_MEMBER' },
        ...counts,
      }),
    ).toBe(7);
  });

  it('counts each connected account for a price per connected account', () => {
    expect(
      countApplicationPriceUnits({
        price: { per: 'CONNECTED_ACCOUNT' },
        ...counts,
      }),
    ).toBe(3);
  });

  it('counts one unit for a persisted price whose unit is null', () => {
    const [{ price }] = collectDeclaredApplicationPrices({
      applications: [
        {
          id: 'application-id',
          universalIdentifier: 'application-universal-identifier',
          name: 'LinkedIn',
          version: '1.0.0',
          sourceType: ApplicationRegistrationSourceType.NPM,
          deletedAt: null,
          acceptedBillingPrices: JSON.parse(
            '[{"universalIdentifier":"b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21","label":"Platform fee","type":"RECURRING","billingPeriod":"MONTHLY","amountCents":1000,"per":null}]',
          ),
        },
      ],
    });

    expect(countApplicationPriceUnits({ price, ...counts })).toBe(1);
  });
});
