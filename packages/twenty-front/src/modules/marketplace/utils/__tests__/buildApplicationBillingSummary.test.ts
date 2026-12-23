import { buildApplicationBillingSummary } from '@/marketplace/utils/buildApplicationBillingSummary';
import {
  ApplicationBillingPriceCurrency,
  ApplicationBillingPriceUnit,
} from '~/generated-metadata/graphql';

const formatAmount = ({ amountCents }: { amountCents: number }) =>
  `$${(amountCents / 100).toFixed(2)}`;

const formatCredits = (creditsPerUnitMicro: number) =>
  `${creditsPerUnitMicro / 1_000_000} credits`;

const buildLabels = (
  args: Omit<
    Parameters<typeof buildApplicationBillingSummary>[0],
    'formatAmount' | 'formatCredits'
  >,
) =>
  buildApplicationBillingSummary({ ...args, formatAmount, formatCredits }).map(
    ({ label }) => label,
  );

describe('buildApplicationBillingSummary', () => {
  it('lists each price with its unit', () => {
    expect(
      buildLabels({
        billsCredits: false,
        billingPrices: [
          {
            amountCents: 700,
            currency: ApplicationBillingPriceCurrency.USD,
            per: ApplicationBillingPriceUnit.CONNECTED_ACCOUNT,
          },
          {
            amountCents: 1500,
            currency: ApplicationBillingPriceCurrency.USD,
            per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
          },
          {
            amountCents: 2000,
            currency: ApplicationBillingPriceCurrency.USD,
            per: null,
          },
        ],
      }),
    ).toEqual([
      'Bill your workspace $7.00 / month per account',
      'Bill your workspace $15.00 / month per member',
      'Bill your workspace $20.00 / month',
      'Let members connect their own accounts',
    ]);
  });

  it('emphasizes the monthly price', () => {
    expect(
      buildApplicationBillingSummary({
        billsCredits: false,
        billingPrices: [
          {
            amountCents: 700,
            currency: ApplicationBillingPriceCurrency.USD,
            per: null,
          },
        ],
        formatAmount,
        formatCredits,
      })[0].emphasis,
    ).toEqual('$7.00 / month');
  });

  it('tells how many units are free', () => {
    expect(
      buildLabels({
        billsCredits: false,
        billingPrices: [
          {
            amountCents: 700,
            currency: ApplicationBillingPriceCurrency.USD,
            per: ApplicationBillingPriceUnit.WORKSPACE_MEMBER,
            freeQuantity: 2,
          },
        ],
      }),
    ).toEqual(['Bill your workspace $7.00 / month per member, first 2 free']);
  });

  it('asks consent to bill credits', () => {
    expect(buildLabels({ billsCredits: true, billingPrices: [] })).toEqual([
      'Bill credits to your workspace',
    ]);
  });

  it('lists the credits charged per unit of each operation that has an amount', () => {
    expect(
      buildLabels({
        billsCredits: true,
        billingPrices: [],
        billingOperationAmounts: [
          { label: 'Person enrichment', creditsPerUnitMicro: 50_000 },
          { label: 'Company enrichment', creditsPerUnitMicro: 250_000 },
        ],
      }),
    ).toEqual([
      'Bill your workspace 0.05 credits per unit of Person enrichment',
      'Bill your workspace 0.25 credits per unit of Company enrichment',
    ]);
  });

  it('keeps the credit consent for an operation that has no amount', () => {
    expect(
      buildLabels({
        billsCredits: true,
        billingPrices: [],
        billingOperationAmounts: [
          { label: 'Person enrichment', creditsPerUnitMicro: 50_000 },
          { label: 'Meeting recording', creditsPerUnitMicro: null },
        ],
      }),
    ).toEqual([
      'Bill your workspace 0.05 credits per unit of Person enrichment',
      'Bill credits to your workspace',
    ]);
  });

  it('emphasizes the credits of an operation', () => {
    expect(
      buildApplicationBillingSummary({
        billsCredits: true,
        billingPrices: [],
        billingOperationAmounts: [
          { label: 'Person enrichment', creditsPerUnitMicro: 50_000 },
        ],
        formatAmount,
        formatCredits,
      })[0].emphasis,
    ).toEqual('0.05 credits');
  });

  it('asks nothing for a free app', () => {
    expect(buildLabels({ billsCredits: false, billingPrices: [] })).toEqual([]);
  });
});
