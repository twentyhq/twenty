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
        shouldIncludeUndeclaredOperations: true,
        installedOperationNames: [],
      }),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        status: 'DECLARED',
      },
      {
        operation: 'enrichCompany',
        label: 'Company enrichment',
        creditsPerUnitMicro: null,
        status: 'DECLARED',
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
          shouldIncludeUndeclaredOperations: true,
          installedOperationNames: [],
        }),
      ).toEqual([
        {
          operation: 'enrichPerson',
          label: 'Person enrichment',
          creditsPerUnitMicro: null,
          status: 'DECLARED',
        },
        {
          operation,
          label: operation,
          creditsPerUnitMicro: 20_000,
          status: 'PENDING',
        },
      ]);
    },
  );

  it('lists as retired an amount whose operation only installed versions still declare', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: { enrichPerson: { label: 'Person enrichment' } },
        billingOperationAmounts: {
          enrichLead: { creditsPerUnitMicro: 20_000 },
          enrichCompany: { creditsPerUnitMicro: 30_000 },
        },
        shouldIncludeUndeclaredOperations: true,
        installedOperationNames: ['enrichPerson', 'enrichCompany'],
      }),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: null,
        status: 'DECLARED',
      },
      {
        operation: 'enrichLead',
        label: 'enrichLead',
        creditsPerUnitMicro: 20_000,
        status: 'PENDING',
      },
      {
        operation: 'enrichCompany',
        label: 'enrichCompany',
        creditsPerUnitMicro: 30_000,
        status: 'RETIRED',
      },
    ]);
  });

  it('leaves out the amounts of undeclared operations when they are not included', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: { enrichPerson: { label: 'Person enrichment' } },
        billingOperationAmounts: {
          enrichPerson: { creditsPerUnitMicro: 50_000 },
          enrichLead: { creditsPerUnitMicro: 20_000 },
        },
        shouldIncludeUndeclaredOperations: false,
        installedOperationNames: [],
      }),
    ).toEqual([
      {
        operation: 'enrichPerson',
        label: 'Person enrichment',
        creditsPerUnitMicro: 50_000,
        status: 'DECLARED',
      },
    ]);
  });

  it('lists nothing for an application that declares no operation and has no amount', () => {
    expect(
      toApplicationBillingOperationAmountDtos({
        declaredOperations: {},
        billingOperationAmounts: null,
        shouldIncludeUndeclaredOperations: true,
        installedOperationNames: [],
      }),
    ).toEqual([]);
  });
});
