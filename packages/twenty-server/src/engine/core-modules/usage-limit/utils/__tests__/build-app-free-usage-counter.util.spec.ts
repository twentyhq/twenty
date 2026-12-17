import { type ApplicationFreeUsage } from 'twenty-shared/application';

import { buildAppFreeUsageCounter } from 'src/engine/core-modules/usage-limit/utils/build-app-free-usage-counter.util';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';

const WORKSPACE_ID = 'workspace-1';
const APPLICATION_ID = 'application-1';
const USER_WORKSPACE_ID = 'user-workspace-1';
const PERIOD = {
  periodStart: new Date('2026-12-01T00:00:00.000Z'),
  periodEnd: new Date('2027-01-01T00:00:00.000Z'),
};

const freeCallRecording: ApplicationFreeUsage = {
  key: 'calls',
  label: 'Free call recording',
  creditsMicro: 10_000_000,
  per: 'user',
  period: 'billingPeriod',
  operationTypes: ['CALL_RECORDING'],
};

describe('buildAppFreeUsageCounter', () => {
  it('builds a per user pot scoped to the user and the application', () => {
    expect(
      buildAppFreeUsageCounter({
        workspaceId: WORKSPACE_ID,
        applicationId: APPLICATION_ID,
        userWorkspaceId: USER_WORKSPACE_ID,
        freeUsage: freeCallRecording,
        period: PERIOD,
      }),
    ).toEqual({
      kind: 'appFreeUsage',
      key: `{${WORKSPACE_ID}}:quota-consumed:APP:CALL_RECORDING:userWorkspace:${USER_WORKSPACE_ID}:application:${APPLICATION_ID}:USER_CREDIT:allowancePeriod:${PERIOD.periodStart.getTime()}`,
      limitValue: 10_000_000,
      unit: UsageUnit.USER_CREDIT,
      resourceType: UsageResourceType.APP,
      periodUnit: 'allowancePeriod',
      ...PERIOD,
      operationTypes: [UsageOperationType.CALL_RECORDING],
      spenderType: 'userWorkspace',
      spenderId: USER_WORKSPACE_ID,
      applicationId: APPLICATION_ID,
    });
  });

  it('builds a per workspace pot spent by the application on every operation', () => {
    const { operationTypes: _operationTypes, ...allUsage } = freeCallRecording;

    expect(
      buildAppFreeUsageCounter({
        workspaceId: WORKSPACE_ID,
        applicationId: APPLICATION_ID,
        userWorkspaceId: USER_WORKSPACE_ID,
        freeUsage: { ...allUsage, per: 'workspace', period: 'week' },
        period: PERIOD,
      }),
    ).toMatchObject({
      key: `{${WORKSPACE_ID}}:quota-consumed:APP:ALL:application:${APPLICATION_ID}:USER_CREDIT:week:${PERIOD.periodStart.getTime()}`,
      periodUnit: 'week',
      operationTypes: [UsageOperationType.ALL],
      spenderType: 'application',
      spenderId: APPLICATION_ID,
    });
  });

  it('builds no per user pot for a charge that names no user', () => {
    expect(
      buildAppFreeUsageCounter({
        workspaceId: WORKSPACE_ID,
        applicationId: APPLICATION_ID,
        userWorkspaceId: null,
        freeUsage: freeCallRecording,
        period: PERIOD,
      }),
    ).toBeNull();
  });
});
