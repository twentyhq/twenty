import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type ApplicationBillingPrice } from 'twenty-shared/application';

import { BillingPlanKey } from 'src/engine/core-modules/billing/enums/billing-plan-key.enum';

const APPLICATION_UNIVERSAL_IDENTIFIER = '5d0f6c1e-7b1a-4a53-9a0e-4f2f6c3b8d11';
const BASE_PRODUCT_ID = 'prod_plan_application_prices_test';

const INCLUDED_PRICE: ApplicationBillingPrice = {
  universalIdentifier: '5d0f6c1e-7b1a-4a53-9a0e-4f2f6c3b8d12',
  label: 'Connected account',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 700,
  per: 'CONNECTED_ACCOUNT',
};

const PRICE_IN_NO_PLAN: ApplicationBillingPrice = {
  ...INCLUDED_PRICE,
  universalIdentifier: '5d0f6c1e-7b1a-4a53-9a0e-4f2f6c3b8d13',
  label: 'Platform',
};

const findPlanApplicationPrices = async () => {
  const response = await makeMetadataApiRequest({
    query: gql`
      query BillingPlanApplicationPrices {
        billingPlanApplicationPrices {
          applicationUniversalIdentifier
          applicationName
          price {
            universalIdentifier
            amountCents
            per
          }
          planInclusions {
            planKey
            includedPerWorkspaceMember
            includedPerWorkspace
            isFullyIncluded
          }
        }
      }
    `,
  });

  expect(response.body.errors).toBeUndefined();

  return response.body.data.billingPlanApplicationPrices;
};

describe('billingPlanApplicationPrices query', () => {
  beforeEach(async () => {
    await globalThis.testDataSource.query(
      `INSERT INTO core."applicationRegistration"
         ("universalIdentifier", name, "oAuthClientId", manifest)
       VALUES ($1, 'LinkedIn', $2, $3::jsonb)`,
      [
        APPLICATION_UNIVERSAL_IDENTIFIER,
        randomUUID(),
        JSON.stringify({
          application: {
            billing: { prices: [INCLUDED_PRICE, PRICE_IN_NO_PLAN] },
          },
        }),
      ],
    );
    await globalThis.testDataSource.query(
      `INSERT INTO core."billingProduct" ("stripeProductId", name, active, metadata)
       VALUES ($1, 'Organization', true, $2::jsonb)`,
      [
        BASE_PRODUCT_ID,
        JSON.stringify({
          planKey: BillingPlanKey.ORGANIZATION_V3,
          productKey: 'BASE_PRODUCT',
          [`app:${APPLICATION_UNIVERSAL_IDENTIFIER}`]: JSON.stringify({
            prices: {
              [INCLUDED_PRICE.universalIdentifier]: {
                includedPerWorkspaceMember: 1,
              },
            },
          }),
        }),
      ],
    );
    await globalThis.testDataSource.query(
      `INSERT INTO core."billingPrice"
         ("stripePriceId", "stripeProductId", active, currency, "taxBehavior",
          type, "billingScheme", "usageType", interval, "unitAmount", metadata)
       VALUES ('price_plan_application_prices_test', $1, true, 'usd', 'UNSPECIFIED',
               'RECURRING', 'PER_UNIT', 'LICENSED', 'month', 1900, '{}')`,
      [BASE_PRODUCT_ID],
    );
  });

  afterEach(async () => {
    await globalThis.testDataSource.query(
      `DELETE FROM core."billingPrice" WHERE "stripeProductId" = $1`,
      [BASE_PRODUCT_ID],
    );
    await globalThis.testDataSource.query(
      `DELETE FROM core."billingProduct" WHERE "stripeProductId" = $1`,
      [BASE_PRODUCT_ID],
    );
    await globalThis.testDataSource.query(
      `DELETE FROM core."applicationRegistration" WHERE "universalIdentifier" = $1`,
      [APPLICATION_UNIVERSAL_IDENTIFIER],
    );
  });

  it('should return only the application prices a plan includes units of', async () => {
    expect(await findPlanApplicationPrices()).toEqual([
      {
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        applicationName: 'LinkedIn',
        price: {
          universalIdentifier: INCLUDED_PRICE.universalIdentifier,
          amountCents: 700,
          per: 'CONNECTED_ACCOUNT',
        },
        planInclusions: [
          {
            planKey: BillingPlanKey.ORGANIZATION_V3,
            includedPerWorkspaceMember: 1,
            includedPerWorkspace: 0,
            isFullyIncluded: false,
          },
        ],
      },
    ]);
  });

  it('should leave out an application whose registration was deleted', async () => {
    await globalThis.testDataSource.query(
      `UPDATE core."applicationRegistration" SET "deletedAt" = now() WHERE "universalIdentifier" = $1`,
      [APPLICATION_UNIVERSAL_IDENTIFIER],
    );

    expect(await findPlanApplicationPrices()).toEqual([]);
  });
});
