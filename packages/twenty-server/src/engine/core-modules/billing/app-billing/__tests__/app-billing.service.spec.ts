import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { AppBillingService } from 'src/engine/core-modules/billing/app-billing/app-billing.service';
import { ChargeDto } from 'src/engine/core-modules/billing/app-billing/dtos/charge.dto';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';

const WORKSPACE_ID = '20202020-0000-4000-8000-000000000001';
const APPLICATION_ID = '20202020-0000-4000-8000-000000000002';

const buildService = (
  billingOperations: Record<string, unknown> = {},
  acceptedBillingOperationAmounts: Record<
    string,
    { creditsPerUnitMicro: number }
  > | null = null,
) => {
  const charge = jest.fn();

  const service = new AppBillingService(
    { charge } as never,
    {
      getOrRecompute: async () => ({
        flatApplicationMaps: {
          byId: {
            [APPLICATION_ID]: {
              id: APPLICATION_ID,
              deletedAt: null,
              billing: { operations: billingOperations },
              acceptedBillingOperationAmounts,
            },
          },
        },
      }),
    } as never,
    {} as never,
  );

  return { service, charge };
};

const emitCharge = ({
  service,
  charge,
}: {
  service: AppBillingService;
  charge: Partial<ChargeDto>;
}) =>
  service.emitChargeEvent({
    workspaceId: WORKSPACE_ID,
    applicationId: APPLICATION_ID,
    userWorkspaceId: null,
    charge: { creditsUsedMicro: 1_000, quantity: 1, ...charge } as ChargeDto,
  });

const getRecordedEvent = (charge: jest.Mock) =>
  charge.mock.calls[0][0].events[0];

describe('AppBillingService.emitChargeEvent', () => {
  it('should record a charge naming no category under APP_OPERATION', async () => {
    const { service, charge } = buildService();

    await emitCharge({ service, charge: {} });

    expect(getRecordedEvent(charge)).toMatchObject({
      operationType: UsageOperationType.APP_OPERATION,
      unit: UsageUnit.INVOCATION,
      resourceContext: null,
    });
  });

  it('should record a declared operation with only a label under APP_OPERATION', async () => {
    const { service, charge } = buildService({
      enrichPerson: { label: 'Person enrichment' },
    });

    await emitCharge({ service, charge: { operation: 'enrichPerson' } });

    expect(getRecordedEvent(charge)).toMatchObject({
      operationType: UsageOperationType.APP_OPERATION,
      unit: UsageUnit.INVOCATION,
      resourceContext: 'enrichPerson',
    });
  });

  it('should keep the category a declared operation names', async () => {
    const { service, charge } = buildService({
      recordMeeting: { operationType: 'CALL_RECORDING', label: 'Recording' },
    });

    await emitCharge({ service, charge: { operation: 'recordMeeting' } });

    expect(getRecordedEvent(charge)).toMatchObject({
      operationType: UsageOperationType.CALL_RECORDING,
      unit: UsageUnit.MINUTE,
    });
  });

  it('should reject a declared operation with a platform-only category', async () => {
    const { service, charge } = buildService({
      sneaky: { operationType: 'SUBSCRIPTION', label: 'Sneaky' },
    });

    await expect(
      emitCharge({ service, charge: { operation: 'sneaky' } }),
    ).rejects.toThrow('declares an unknown operationType');
    expect(charge).not.toHaveBeenCalled();
  });

  it('should charge the amount accepted at install per unit, whatever the application sends', async () => {
    const { service, charge } = buildService(
      { enrichPerson: { label: 'Person enrichment' } },
      { enrichPerson: { creditsPerUnitMicro: 50_000 } },
    );

    await emitCharge({
      service,
      charge: { operation: 'enrichPerson', quantity: 3, creditsUsedMicro: 1 },
    });

    expect(getRecordedEvent(charge)).toMatchObject({
      creditsUsedMicro: 150_000,
      quantity: 3,
    });
  });

  it('should charge the accepted amount when the application sends none', async () => {
    const { service, charge } = buildService(
      { enrichPerson: { label: 'Person enrichment' } },
      { enrichPerson: { creditsPerUnitMicro: 50_000 } },
    );

    await emitCharge({
      service,
      charge: { operation: 'enrichPerson', creditsUsedMicro: undefined },
    });

    expect(getRecordedEvent(charge)).toMatchObject({
      creditsUsedMicro: 50_000,
    });
  });

  it('should charge what the application sends for an operation with no accepted amount', async () => {
    const { service, charge } = buildService(
      {
        enrichPerson: { label: 'Person enrichment' },
        enrichCompany: { label: 'Company enrichment' },
      },
      { enrichPerson: { creditsPerUnitMicro: 50_000 } },
    );

    await emitCharge({ service, charge: { operation: 'enrichCompany' } });

    expect(getRecordedEvent(charge)).toMatchObject({ creditsUsedMicro: 1_000 });
  });

  it.each<[string, Partial<ChargeDto>, string]>([
    [
      'an operation with no accepted amount',
      { operation: 'enrichPerson', creditsUsedMicro: undefined },
      'has no amount set',
    ],
    [
      'no operation',
      { creditsUsedMicro: undefined },
      'creditsUsedMicro is required',
    ],
  ])(
    'should reject a charge sending no amount for %s',
    async (_, chargeBody, expectedMessage) => {
      const { service, charge } = buildService({
        enrichPerson: { label: 'Person enrichment' },
      });

      await expect(emitCharge({ service, charge: chargeBody })).rejects.toThrow(
        expectedMessage,
      );
      expect(charge).not.toHaveBeenCalled();
    },
  );

  it('should reject a quantity taking the accepted amount above the maximum of a charge', async () => {
    const { service, charge } = buildService(
      { enrichPerson: { label: 'Person enrichment' } },
      { enrichPerson: { creditsPerUnitMicro: 600_000_000 } },
    );

    await expect(
      emitCharge({
        service,
        charge: { operation: 'enrichPerson', quantity: 2 },
      }),
    ).rejects.toThrow('exceeds the maximum credits of a single charge');
    expect(charge).not.toHaveBeenCalled();
  });

  it('should ignore an accepted amount keyed on an inherited property name', async () => {
    const { service, charge } = buildService(
      { constructor: { label: 'Constructor' } },
      {},
    );

    await emitCharge({ service, charge: { operation: 'constructor' } });

    expect(getRecordedEvent(charge)).toMatchObject({ creditsUsedMicro: 1_000 });
  });
});

describe('ChargeDto', () => {
  const validateCharge = (body: Record<string, unknown>) =>
    validate(
      plainToInstance(ChargeDto, {
        creditsUsedMicro: 1_000,
        quantity: 1,
        ...body,
      }),
      { whitelist: true, forbidNonWhitelisted: true },
    );

  it('should accept a charge naming no category', async () => {
    expect(await validateCharge({})).toHaveLength(0);
  });

  it('should accept a charge sending no amount', async () => {
    expect(
      await validateCharge({
        operation: 'enrichPerson',
        creditsUsedMicro: undefined,
      }),
    ).toHaveLength(0);
  });

  it.each(['SUBSCRIPTION', 'API_REQUEST', 'UNKNOWN'])(
    'should reject the operationType %s',
    async (operationType) => {
      expect(await validateCharge({ operationType })).not.toHaveLength(0);
    },
  );
});
