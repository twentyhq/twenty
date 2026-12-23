import { isApplicationBillingPrice } from '@/application/isApplicationBillingPrice';

const price = {
  universalIdentifier: 'b7e41d08-2a93-4f5c-8d16-0c9e3b5a7f21',
  label: 'Per member',
  type: 'RECURRING',
  billingPeriod: 'MONTHLY',
  amountCents: 1000,
};

describe('isApplicationBillingPrice', () => {
  it('should accept a price with only the required fields', () => {
    expect(isApplicationBillingPrice(price)).toBe(true);
  });

  it('should accept a price with every optional field', () => {
    expect(
      isApplicationBillingPrice({
        ...price,
        description: 'Monthly price per workspace member',
        currency: 'USD',
        per: 'WORKSPACE_MEMBER',
        freeQuantity: 2,
        planOverrides: {
          PRO: { amountCents: 700, freeQuantity: 2 },
          ORGANIZATION: { amountCents: 0 },
        },
      }),
    ).toBe(true);
  });

  it.each([
    ['a non object', 'price'],
    ['an array', [price]],
    ['a non uuid universalIdentifier', { ...price, universalIdentifier: 'a' }],
    ['an empty label', { ...price, label: '' }],
    ['an empty description', { ...price, description: '' }],
    ['an unknown type', { ...price, type: 'ONE_TIME' }],
    ['an unknown billingPeriod', { ...price, billingPeriod: 'YEARLY' }],
    ['a negative amountCents', { ...price, amountCents: -1 }],
    ['an unknown currency', { ...price, currency: 'EUR' }],
    ['an unknown unit', { ...price, per: 'CONNECTION' }],
    ['free units on a flat price', { ...price, freeQuantity: 2 }],
    [
      'a fractional number of free units',
      { ...price, per: 'WORKSPACE_MEMBER', freeQuantity: 1.5 },
    ],
    ['zero free units', { ...price, per: 'WORKSPACE_MEMBER', freeQuantity: 0 }],
    ['plan terms that are not keyed by plan', { ...price, planOverrides: [] }],
    [
      'a plan without an amount',
      { ...price, planOverrides: { PRO: { freeQuantity: 2 } } },
    ],
    [
      'a negative plan amount',
      { ...price, planOverrides: { PRO: { amountCents: -1 } } },
    ],
    [
      'plan free units on a flat price',
      {
        ...price,
        planOverrides: { PRO: { amountCents: 700, freeQuantity: 2 } },
      },
    ],
  ])('should reject %s', (_, value) => {
    expect(isApplicationBillingPrice(value)).toBe(false);
  });
});
