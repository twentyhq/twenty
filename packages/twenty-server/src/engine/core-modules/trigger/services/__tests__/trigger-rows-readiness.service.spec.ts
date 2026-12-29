import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-workflow-triggers-upgrade-command-name.constant';
import { TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS } from 'src/engine/core-modules/trigger/constants/trigger-rows-readiness-recheck-interval-ms.constant';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';

describe('TriggerRowsReadinessService', () => {
  let isLastAttemptCompleted: jest.Mock;
  let service: TriggerRowsReadinessService;

  beforeEach(async () => {
    jest.useFakeTimers();
    jest.spyOn(Logger.prototype, 'log').mockImplementation();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();

    isLastAttemptCompleted = jest.fn().mockResolvedValue(false);

    const module = await Test.createTestingModule({
      providers: [
        TriggerRowsReadinessService,
        {
          provide: UpgradeMigrationService,
          useValue: { isLastAttemptCompleted },
        },
      ],
    }).compile();

    service = module.get(TriggerRowsReadinessService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('should not be ready while the reconcile of the target is not recorded as completed', async () => {
    await expect(service.areTriggerRowsReady('LOGIC_FUNCTION')).resolves.toBe(
      false,
    );
    expect(isLastAttemptCompleted).toHaveBeenCalledWith({
      name: RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
      workspaceId: null,
    });
  });

  it('should read the record at most once per interval while it is not ready, whatever the number of askers', async () => {
    await Promise.all([
      service.areTriggerRowsReady('LOGIC_FUNCTION'),
      service.areTriggerRowsReady('LOGIC_FUNCTION'),
      service.areTriggerRowsReady('AGENT'),
    ]);

    jest.advanceTimersByTime(TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS - 1);

    await expect(service.areTriggerRowsReady('AGENT')).resolves.toBe(false);
    expect(isLastAttemptCompleted).toHaveBeenCalledTimes(1);
  });

  it('should read the reconcile of workflows apart from the one of logic functions and agents', async () => {
    isLastAttemptCompleted.mockImplementation(
      async ({ name }: { name: string }) =>
        name === RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME,
    );

    await expect(
      service.findTargetTypesWithoutReadyTriggerRows(),
    ).resolves.toEqual(['LOGIC_FUNCTION', 'AGENT']);
    expect(isLastAttemptCompleted).toHaveBeenCalledTimes(2);
  });

  it('should become ready once the record appears, at the next read', async () => {
    await service.areTriggerRowsReady('LOGIC_FUNCTION');

    isLastAttemptCompleted.mockResolvedValue(true);
    jest.advanceTimersByTime(TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS);

    await expect(service.areTriggerRowsReady('LOGIC_FUNCTION')).resolves.toBe(
      true,
    );
    expect(isLastAttemptCompleted).toHaveBeenCalledTimes(2);
  });

  it('should stay ready without reading the record again', async () => {
    isLastAttemptCompleted.mockResolvedValue(true);

    await service.areTriggerRowsReady('LOGIC_FUNCTION');

    isLastAttemptCompleted.mockResolvedValue(false);
    jest.advanceTimersByTime(TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS * 10);

    await expect(service.areTriggerRowsReady('AGENT')).resolves.toBe(true);
    expect(isLastAttemptCompleted).toHaveBeenCalledTimes(1);
  });

  it('should not be ready when the record cannot be read, and read it again after the interval', async () => {
    isLastAttemptCompleted.mockRejectedValueOnce(
      new Error('Database unavailable'),
    );

    await expect(service.areTriggerRowsReady('AGENT')).resolves.toBe(false);

    isLastAttemptCompleted.mockResolvedValue(true);
    jest.advanceTimersByTime(TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS);

    await expect(service.areTriggerRowsReady('AGENT')).resolves.toBe(true);
  });

  it('should name the target types whose trigger rows are not ready', async () => {
    await expect(
      service.findTargetTypesWithoutReadyTriggerRows(),
    ).resolves.toEqual(['LOGIC_FUNCTION', 'AGENT', 'WORKFLOW']);

    isLastAttemptCompleted.mockResolvedValue(true);
    jest.advanceTimersByTime(TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS);

    await expect(
      service.findTargetTypesWithoutReadyTriggerRows(),
    ).resolves.toEqual([]);
  });

  it('should read the record again once its readiness is forgotten', async () => {
    isLastAttemptCompleted.mockResolvedValue(true);
    await service.areTriggerRowsReady('LOGIC_FUNCTION');

    isLastAttemptCompleted.mockResolvedValue(false);
    service.forgetReadiness();

    await expect(service.areTriggerRowsReady('LOGIC_FUNCTION')).resolves.toBe(
      false,
    );
  });
});
