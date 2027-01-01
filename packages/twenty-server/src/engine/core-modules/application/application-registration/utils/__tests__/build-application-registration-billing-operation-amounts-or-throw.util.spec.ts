import { buildApplicationRegistrationBillingOperationAmountsOrThrow } from 'src/engine/core-modules/application/application-registration/utils/build-application-registration-billing-operation-amounts-or-throw.util';

describe('buildApplicationRegistrationBillingOperationAmountsOrThrow', () => {
  it('keys the amounts on the operation name', () => {
    expect(
      buildApplicationRegistrationBillingOperationAmountsOrThrow([
        { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
        { operation: 'enrichCompany', creditsPerUnitMicro: 0 },
      ]),
    ).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50_000 },
      enrichCompany: { creditsPerUnitMicro: 0 },
    });
  });

  it.each(['constructor', '__proto__'])(
    'stores the operation %s as an own entry',
    (operation) => {
      const billingOperationAmounts =
        buildApplicationRegistrationBillingOperationAmountsOrThrow([
          { operation, creditsPerUnitMicro: 50_000 },
        ]);

      expect(Object.entries(billingOperationAmounts)).toEqual([
        [operation, { creditsPerUnitMicro: 50_000 }],
      ]);
    },
  );

  it.each([' enrichPerson', 'enrichPerson ', ' '])(
    'rejects the operation "%s" that starts or ends with a space',
    (operation) => {
      expect(() =>
        buildApplicationRegistrationBillingOperationAmountsOrThrow([
          { operation, creditsPerUnitMicro: 50_000 },
        ]),
      ).toThrow('starts or ends with a space');
    },
  );

  it('rejects an operation set twice', () => {
    expect(() =>
      buildApplicationRegistrationBillingOperationAmountsOrThrow([
        { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
        { operation: 'enrichPerson', creditsPerUnitMicro: 60_000 },
      ]),
    ).toThrow('is set more than once');
  });
});
