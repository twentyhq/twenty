import { type ExceptionHandlerService } from 'src/engine/core-modules/exception-handler/exception-handler.service';
import { type CalendarChannelEntity } from 'src/engine/metadata-modules/calendar-channel/entities/calendar-channel.entity';
import { type WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { CALENDAR_THROTTLE_MAX_ATTEMPTS } from 'src/modules/calendar/calendar-event-import-manager/constants/calendar-throttle-max-attempts';
import {
  CalendarEventImportDriverException,
  CalendarEventImportDriverExceptionCode,
} from 'src/modules/calendar/calendar-event-import-manager/drivers/exceptions/calendar-event-import-driver.exception';
import { CalendarEventImportException } from 'src/modules/calendar/calendar-event-import-manager/exceptions/calendar-event-import.exception';
import {
  CalendarEventImportErrorHandlerService,
  CalendarEventImportSyncStep,
} from 'src/modules/calendar/calendar-event-import-manager/services/calendar-event-import-exception-handler.service';
import { type CalendarServerUnreachableWakeUpService } from 'src/modules/calendar/calendar-event-import-manager/services/calendar-server-unreachable-wake-up.service';
import { type CalendarChannelSyncStatusService } from 'src/modules/calendar/common/services/calendar-channel-sync-status.service';

describe('CalendarEventImportErrorHandlerService', () => {
  const workspaceId = 'workspace-id';

  let calendarChannelRepository: { increment: jest.Mock };
  let calendarChannelSyncStatusService: {
    markAsFailedUnknownAndFlushCalendarEventsToImport: jest.Mock;
    markAsCalendarEventListFetchPending: jest.Mock;
  };
  let exceptionHandlerService: { captureExceptions: jest.Mock };
  let calendarServerUnreachableWakeUpService: {
    recordUnreachableAttempt: jest.Mock;
  };
  let service: CalendarEventImportErrorHandlerService;

  beforeEach(() => {
    calendarChannelRepository = { increment: jest.fn() };
    calendarChannelSyncStatusService = {
      markAsFailedUnknownAndFlushCalendarEventsToImport: jest.fn(),
      markAsCalendarEventListFetchPending: jest.fn(),
    };
    exceptionHandlerService = { captureExceptions: jest.fn() };
    calendarServerUnreachableWakeUpService = {
      recordUnreachableAttempt: jest.fn(),
    };

    service = new CalendarEventImportErrorHandlerService(
      calendarChannelRepository as unknown as WorkspaceScopedRepository<CalendarChannelEntity>,
      calendarChannelSyncStatusService as unknown as CalendarChannelSyncStatusService,
      exceptionHandlerService as unknown as ExceptionHandlerService,
      calendarServerUnreachableWakeUpService as unknown as CalendarServerUnreachableWakeUpService,
    );
  });

  it('should report the underlying temporary error once the throttle limit is reached', async () => {
    const temporaryException = new CalendarEventImportDriverException(
      'Microsoft Graph API UnknownError 502 error: Bad Gateway',
      CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR,
    );

    await expect(
      service.handleDriverException(
        temporaryException,
        CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
        {
          id: 'calendar-channel-id',
          throttleFailureCount: CALENDAR_THROTTLE_MAX_ATTEMPTS,
        },
        workspaceId,
      ),
    ).rejects.toThrow(
      /with throttleFailureCount 5: Microsoft Graph API UnknownError 502 error: Bad Gateway$/,
    );

    expect(
      calendarChannelSyncStatusService.markAsFailedUnknownAndFlushCalendarEventsToImport,
    ).toHaveBeenCalledTimes(1);
    expect(
      calendarChannelSyncStatusService.markAsFailedUnknownAndFlushCalendarEventsToImport,
    ).toHaveBeenCalledWith(['calendar-channel-id'], workspaceId);
    expect(exceptionHandlerService.captureExceptions).toHaveBeenCalledTimes(1);

    const [[capturedExceptions, options]] =
      exceptionHandlerService.captureExceptions.mock.calls;

    expect(capturedExceptions[0]).toBeInstanceOf(CalendarEventImportException);
    expect(capturedExceptions[0].message).toContain(
      'Microsoft Graph API UnknownError 502 error: Bad Gateway',
    );
    expect(options.additionalData).toEqual({
      calendarChannelId: 'calendar-channel-id',
      syncStep: CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
      throttleFailureCount: CALENDAR_THROTTLE_MAX_ATTEMPTS,
      exceptionMessage:
        'Microsoft Graph API UnknownError 502 error: Bad Gateway',
    });
  });

  it('should retry without reporting below the throttle limit', async () => {
    await service.handleDriverException(
      new CalendarEventImportDriverException(
        'Microsoft Graph API UnknownError 502 error: Bad Gateway',
        CalendarEventImportDriverExceptionCode.TEMPORARY_ERROR,
      ),
      CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
      { id: 'calendar-channel-id', throttleFailureCount: 1 },
      workspaceId,
    );

    expect(calendarChannelRepository.increment).toHaveBeenCalledTimes(1);
    expect(calendarChannelRepository.increment).toHaveBeenCalledWith(
      workspaceId,
      { id: 'calendar-channel-id' },
      'throttleFailureCount',
      1,
    );
    expect(
      calendarChannelSyncStatusService.markAsCalendarEventListFetchPending,
    ).toHaveBeenCalledTimes(1);
    expect(
      calendarChannelSyncStatusService.markAsCalendarEventListFetchPending,
    ).toHaveBeenCalledWith(['calendar-channel-id'], workspaceId, true);
    expect(exceptionHandlerService.captureExceptions).not.toHaveBeenCalled();
  });

  it('records an unreachable server attempt and retries without reporting', async () => {
    await service.handleDriverException(
      new CalendarEventImportDriverException(
        'connect ETIMEDOUT 185.125.25.28:443',
        CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE,
      ),
      CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
      { id: 'calendar-channel-id', throttleFailureCount: 1 },
      workspaceId,
    );

    expect(
      calendarServerUnreachableWakeUpService.recordUnreachableAttempt,
    ).toHaveBeenCalledWith({
      workspaceId,
      calendarChannelId: 'calendar-channel-id',
    });
    expect(
      calendarChannelSyncStatusService.markAsCalendarEventListFetchPending,
    ).toHaveBeenCalledWith(['calendar-channel-id'], workspaceId, true);
    expect(exceptionHandlerService.captureExceptions).not.toHaveBeenCalled();
  });

  it('leaves an unreachable server to the relaunch cron without reporting once retries are exhausted', async () => {
    await service.handleDriverException(
      new CalendarEventImportDriverException(
        'connect ETIMEDOUT 185.125.25.28:443',
        CalendarEventImportDriverExceptionCode.SERVER_UNREACHABLE,
      ),
      CalendarEventImportSyncStep.CALENDAR_EVENT_LIST_FETCH,
      {
        id: 'calendar-channel-id',
        throttleFailureCount: CALENDAR_THROTTLE_MAX_ATTEMPTS,
      },
      workspaceId,
    );

    expect(
      calendarChannelSyncStatusService.markAsFailedUnknownAndFlushCalendarEventsToImport,
    ).toHaveBeenCalledWith(['calendar-channel-id'], workspaceId);
    expect(exceptionHandlerService.captureExceptions).not.toHaveBeenCalled();
  });
});
