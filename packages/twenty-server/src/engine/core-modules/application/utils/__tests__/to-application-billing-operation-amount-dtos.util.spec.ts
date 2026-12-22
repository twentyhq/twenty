import { toApplicationBillingOperationAmountDtos } from 'src/engine/core-modules/application/utils/to-application-billing-operation-amount-dtos.util';

const DECLARED_OPERATIONS = {
  enrichPerson: { label: 'Person enrichment' },
  enrichCompany: { label: 'Company enrichment' },
};

describe('toApplicationBillingOperationAmountDtos', () => {
  it('lists every declared operation, with no amount until one is set', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: DECLARED_OPERATIONS,
        billingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
        },
        shouldIncludePendingOperations: true,
      }),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        isPending: false,
      },
      {
        operation: 'enrichCompany',
        label: 'Company enrichment',
        creditsPerUnitMicro: null,
        isPending: false,
      },
    ]);
  });

  it.each(['enrichLead', 'constructor'])(
    'lists the amount set ahead for %s as pending, after the declared operations',
    (operation) => {
      expect(
        toApplicationBillingOperationAmountDtos({
          declaredOperations: { enrichPerson: { label: 'Person enrichment' } },
          billingOperationAmounts: {
            [operation]: { creditsPerUnitMicro: 20_000 },
          },
          shouldIncludePendingOperations: true,
        }),
      ).toEqual([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: null,
          isPending: false,
        },
        {
          operation,
          label: operation,
          creditsPerUnitMicro: 20_000,
          isPending: true,
        },
      ]);
    },
  );

  it('leaves the amounts set ahead out when pending operations are not included', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: { enrichPerson: { label: 'Person enrichment' } },
        billingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
          enrichLead: { creditsPerUnitMicro: 20_000 },
        },
        shouldIncludePendingOperations: false,
      }),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        isPending: false,
      },
    ]);
  });

  it('lists nothing for an application that declares no operation and has no amount', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: {},
        billingOperationAmounts: null,
        shouldIncludePendingOperations: true,
      }),
    ).toEqual([]);
  });
});
