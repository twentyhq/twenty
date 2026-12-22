import { buildApplicationRegistrationBillingOperationAmountsOrThrow } from 'src/engine/core-modules/application/application-registration/utils/build-application-registration-billing-operation-amounts-or-throw.util';

const DECLARED_OPERATIONS = {
  enrichPerson: { label: 'Person enrichment' },
  enrichCompany: { label: 'Company enrichment' },
};

describe('buildApplicationRegistrationBillingOperationAmountsOrThrow', () => {
  it('keys the amounts on the operation name', () => {
    expect(
      buildApplicationRegistrationBillingOperationAmountsOrThrow({
        declaredOperations: DECLARED_OPERATIONS,
        billingOperationAmountInputs: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
          { operation: 'enrichCompany', creditsPerUnitMicro: 0 },
        ],
      }),
    ).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50_000 },
      enrichCompany: { creditsPerUnitMicro: 0 },
    });
  });

  it.each(['enrichLead', 'constructor', '__proto__'])(
    'rejects the operation %s the application does not declare',
    (operation) => {
      expect(() =>
        buildApplicationRegistrationBillingOperationAmountsOrThrow({
          declaredOperations: DECLARED_OPERATIONS,
          billingOperationAmountInputs: [
            { operation, creditsPerUnitMicro: 50_000 },
          ],
        }),
      ).toThrow('is not declared by this application');
    },
  );

  it('rejects an operation set twice', () => {
    expect(() =>
      buildApplicationRegistrationBillingOperationAmountsOrThrow({
        declaredOperations: DECLARED_OPERATIONS,
        billingOperationAmountInputs: [
          { operation: 'enrichPerson', creditsPerUnitMicro: 50_000 },
          { operation: 'enrichPerson', creditsPerUnitMicro: 60_000 },
        ],
      }),
    ).toThrow('is set more than once');
  });
});
