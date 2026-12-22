import { resolveAcceptedBillingOperationAmountsOnInstallCompleted } from 'src/engine/core-modules/application/utils/resolve-accepted-billing-operation-amounts-on-install-completed.util';

describe('resolveAcceptedBillingOperationAmountsOnInstallCompleted', () => {
  it('accepts the registration amounts on a first install', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: null,
        registrationBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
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
      }),
    ).toEqual({
      enrichPerson: { creditsPerUnitMicro: 50_000 },
      enrichCompany: { creditsPerUnitMicro: 20_000 },
    });
  });

  it('leaves the accepted amounts untouched while the registration manages none', () => {
    expect(
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
        registrationBillingOperationAmounts: null,
      }),
    ).toBeUndefined();
  });
});
