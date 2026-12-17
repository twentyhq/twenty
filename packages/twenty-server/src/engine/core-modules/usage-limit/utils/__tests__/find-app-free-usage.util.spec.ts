import { type ApplicationFreeUsage } from 'twenty-shared/application';

import { findAppFreeUsage } from 'src/engine/core-modules/usage-limit/utils/find-app-free-usage.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';

const freeCallRecording: ApplicationFreeUsage = {
  key: 'calls',
  label: 'Free call recording',
  creditsMicro: 10_000_000,
  per: 'user',
  period: 'billingPeriod',
  operationTypes: ['CALL_RECORDING'],
  planKeys: ['ORGANIZATION_V2'],
};

const freeOperations: ApplicationFreeUsage = {
  key: 'operations',
  label: 'Free operations',
  creditsMicro: 1_000_000,
  per: 'workspace',
  period: 'month',
  operationTypes: ['APP_OPERATION', 'EMAIL_SEND'],
};

describe('findAppFreeUsage', () => {
  it('finds the entry covering the operation type on a listed plan', () => {
    expect(
      findAppFreeUsage({
        freeUsageEntries: [freeOperations, freeCallRecording],
        operationType: UsageOperationType.CALL_RECORDING,
        planKey: 'ORGANIZATION_V2',
      }),
    ).toEqual(freeCallRecording);
  });

  it('shares one entry between the operation types it lists', () => {
    expect(
      findAppFreeUsage({
        freeUsageEntries: [freeCallRecording, freeOperations],
        operationType: UsageOperationType.EMAIL_SEND,
        planKey: null,
      }),
    ).toEqual(freeOperations);
  });

  it('applies an entry without operation types to every operation', () => {
    const { operationTypes: _operationTypes, ...allUsage } = freeOperations;

    expect(
      findAppFreeUsage({
        freeUsageEntries: [allUsage],
        operationType: UsageOperationType.WEB_SEARCH,
        planKey: null,
      }),
    ).toEqual(allUsage);
  });

  it.each([
    ['another plan', 'PRO_V2'],
    ['no subscription plan', null],
  ])('skips an entry restricted to other plans on %s', (_, planKey) => {
    expect(
      findAppFreeUsage({
        freeUsageEntries: [freeCallRecording],
        operationType: UsageOperationType.CALL_RECORDING,
        planKey,
      }),
    ).toBeUndefined();
  });

  it('skips an entry covering other operation types', () => {
    expect(
      findAppFreeUsage({
        freeUsageEntries: [freeOperations],
        operationType: UsageOperationType.CALL_RECORDING,
        planKey: null,
      }),
    ).toBeUndefined();
  });

  it.each([
    ['no declaration', undefined],
    ['a non array declaration', { calls: freeCallRecording }],
    [
      'a malformed entry',
      [{ ...freeCallRecording, planKeys: undefined, creditsMicro: -1 }],
    ],
  ])('finds nothing in %s', (_, freeUsageEntries) => {
    expect(
      findAppFreeUsage({
        freeUsageEntries,
        operationType: UsageOperationType.CALL_RECORDING,
        planKey: 'ORGANIZATION_V2',
      }),
    ).toBeUndefined();
  });
});
