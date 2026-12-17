import { isApplicationFreeUsage } from '@/application/isApplicationFreeUsage';

const freeUsage = {
  key: 'calls',
  label: 'Free call recording',
  creditsMicro: 10_000_000,
  per: 'user',
  period: 'billingPeriod',
};

describe('isApplicationFreeUsage', () => {
  it('should accept an entry with only the required fields', () => {
    expect(isApplicationFreeUsage(freeUsage)).toBe(true);
  });

  it('should accept an entry with operation types and plan keys', () => {
    expect(
      isApplicationFreeUsage({
        ...freeUsage,
        per: 'workspace',
        period: 'week',
        operationTypes: ['CALL_RECORDING', 'APP_OPERATION'],
        planKeys: ['ORGANIZATION_V2'],
      }),
    ).toBe(true);
  });

  it.each([
    ['a non object', 'calls'],
    ['an array', [freeUsage]],
    ['an empty key', { ...freeUsage, key: '' }],
    ['an empty label', { ...freeUsage, label: '' }],
    ['zero credits', { ...freeUsage, creditsMicro: 0 }],
    ['fractional credits', { ...freeUsage, creditsMicro: 1.5 }],
    ['credits as a string', { ...freeUsage, creditsMicro: '10' }],
    ['an unknown scope', { ...freeUsage, per: 'member' }],
    ['an unknown period', { ...freeUsage, period: 'year' }],
    ['empty operation types', { ...freeUsage, operationTypes: [] }],
    [
      'a platform-only operation type',
      { ...freeUsage, operationTypes: ['SUBSCRIPTION'] },
    ],
    ['empty plan keys', { ...freeUsage, planKeys: [] }],
    ['an empty plan key', { ...freeUsage, planKeys: [''] }],
  ])('should reject %s', (_, value) => {
    expect(isApplicationFreeUsage(value)).toBe(false);
  });
});
