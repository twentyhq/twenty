import { resolveAcceptedBillingOperationAmountsOnInstallCompleted } from 'src/engine/core-modules/application/utils/resolve-accepted-billing-operation-amounts-on-install-completed.util';

const DECLARED_OPERATIONS = {
  enrichPerson: { label: 'Person enrichment' },
  enrichCompany: { label: 'Company enrichment' },
};

describe('resolveAcceptedBillingOperationAmountsOnInstallCompleted', () => {
  it('accepts the registration amounts on a first install', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: null,
        registrationBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
        declaredOperations: DECLARED_OPERATIONS,
      }),
    ).toEqual({ enrichPerson: { creditsPerUnitMicro: 50_000 } });
  });

  it('keeps an accepted amount and adds the operations without one on an upgrade', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
        registrationBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 90_000 },
          enrichCompany: { creditsPerUnitMicro: 20_000 },
        },
        declaredOperations: DECLARED_OPERATIONS,
      }),
    ).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50_000 },
      enrichCompany: { creditsPerUnitMicro: 20_000 },
    });
  });

  it.each(['enrichLead', 'constructor'])(
    'leaves out the amount set ahead for %s, which the installed version does not declare',
    (operation) => {
      expect(
        resolveAcceptedBillingOperationAmountsOnInstallCompleted({
          acceptedBillingOperationAmounts: null,
          registrationBillingOperationAmounts: {
            enrichPerson: { creditsPerUnitMicro: 50_000 },
            [operation]: { creditsPerUnitMicro: 20_000 },
          },
          declaredOperations: DECLARED_OPERATIONS,
        }),
      ).toEqual({ enrichPerson: { creditsPerUnitMicro: 50_000 } });
    },
  );

  it('keeps the amount accepted for an operation the installed version no longer declares', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: {
          enrichLead: { creditsPerUnitMicro: 30_000 },
        },
        registrationBillingOperationAmounts: {},
        declaredOperations: DECLARED_OPERATIONS,
      }),
    ).toEqual({ enrichLead: { creditsPerUnitMicro: 30_000 } });
  });

  it('leaves the accepted amounts untouched while the registration manages none', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
        registrationBillingOperationAmounts: null,
        declaredOperations: DECLARED_OPERATIONS,
      }),
    ).toBeUndefined();
  });
});
