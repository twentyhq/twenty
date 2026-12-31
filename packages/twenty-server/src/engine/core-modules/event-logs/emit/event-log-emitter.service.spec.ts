import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { StandardEventTriggerEnqueuerService } from 'src/engine/core-modules/event-logs/emit/standard-event-trigger-enqueuer.service';
import { WorkspaceEventSinkService } from 'src/engine/core-modules/event-logs/ingest/workspace-event-sink.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { STANDARD_EVENT_METADATA_DEFINITIONS } from 'src/engine/metadata-modules/event-metadata/constants/standard-event-metadata-definitions.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const USER_ID = 'user-id';
const STANDARD_APPLICATION_ID = 'standard-application-id';
const AUTH_SESSION_IDENTIFIER =
  STANDARD_EVENT_METADATA_DEFINITIONS.authSession.universalIdentifier;
const WEBHOOK_DELIVERED_IDENTIFIER =
  STANDARD_EVENT_METADATA_DEFINITIONS.webhookDelivered.universalIdentifier;

describe('EventLogEmitterService', () => {
  const ingest = jest.fn();
  const isEnabled = jest.fn();
  const add = jest.fn();
  const getOrRecompute = jest.fn();
  let service: EventLogEmitterService;

  const mockTriggers = (
    triggers: { eventUniversalIdentifier: string; isActive: boolean }[],
  ) =>
    getOrRecompute.mockResolvedValue({
      flatTriggerMaps: {
        byUniversalIdentifier: Object.fromEntries(
          triggers.map(({ eventUniversalIdentifier, isActive }, index) => [
            `trigger-${index}`,
            {
              type: 'APP_EVENT',
              isActive,
              settings: { eventUniversalIdentifier },
            },
          ]),
        ),
      },
      flatEventMetadataMaps: {
        byUniversalIdentifier: {
          [AUTH_SESSION_IDENTIFIER]: { applicationId: STANDARD_APPLICATION_ID },
          [WEBHOOK_DELIVERED_IDENTIFIER]: {
            applicationId: STANDARD_APPLICATION_ID,
          },
        },
      },
    });

  beforeEach(async () => {
    jest.resetAllMocks();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    isEnabled.mockReturnValue(true);
    mockTriggers([
      { eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER, isActive: true },
    ]);

    const module = await Test.createTestingModule({
      providers: [
        EventLogEmitterService,
        StandardEventTriggerEnqueuerService,
        {
          provide: WorkspaceEventSinkService,
          useValue: { ingest, isEnabled },
        },
        {
          provide: getQueueToken(MessageQueue.triggerQueue),
          useValue: { add },
        },
        { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
      ],
    }).compile();

    service = module.get(EventLogEmitterService);
  });

  const createContext = () =>
    service.createContext({ workspaceId: WORKSPACE_ID, userId: USER_ID });

  const emitSignIn = () =>
    createContext().emitWorkspaceEvent('authSession', {
      action: 'user_signed_in',
    });

  it('should log an event the server emits and start the triggers listening to it', async () => {
    await emitSignIn();

    expect(ingest).toHaveBeenCalledTimes(1);
    expect(add).toHaveBeenCalledTimes(1);
    expect(add.mock.calls[0][1]).toEqual({
      workspaceId: WORKSPACE_ID,
      emittingApplicationId: STANDARD_APPLICATION_ID,
      eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER,
      occurrence: {
        id: expect.any(String),
        type: 'authSession',
        occurredAt: expect.any(String),
        properties: { actorUserId: USER_ID, action: 'user_signed_in' },
      },
    });
  });

  it('should only log an event that cannot start a trigger, or that no workspace can listen to', async () => {
    await createContext().emitWorkspaceEvent('workspaceCreated', {});
    await service
      .createContext({ userId: USER_ID })
      .emitWorkspaceEvent('userSignedUp', {});

    expect(ingest).toHaveBeenCalledTimes(2);
    expect(getOrRecompute).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it('should start triggers without a log store', async () => {
    isEnabled.mockReturnValue(false);

    await emitSignIn();

    expect(ingest).not.toHaveBeenCalled();
    expect(add).toHaveBeenCalledTimes(1);
  });

  it('should start triggers when the log store fails, and log when the queue fails', async () => {
    ingest.mockRejectedValueOnce(new Error('ClickHouse is down'));

    await expect(emitSignIn()).resolves.toEqual({
      success: false,
    });
    expect(add).toHaveBeenCalledTimes(1);

    add.mockRejectedValueOnce(new Error('Redis is down'));

    await expect(emitSignIn()).resolves.toEqual({
      success: true,
    });
  });

  it.each([
    ['no trigger listens', []],
    [
      'the only listening trigger is paused',
      [{ eventUniversalIdentifier: AUTH_SESSION_IDENTIFIER, isActive: false }],
    ],
  ])('should enqueue nothing when %s', async (_, triggers) => {
    mockTriggers(triggers);

    await emitSignIn();

    expect(add).not.toHaveBeenCalled();
  });

  it('should log a batch in one write', async () => {
    mockTriggers([
      {
        eventUniversalIdentifier: WEBHOOK_DELIVERED_IDENTIFIER,
        isActive: true,
      },
    ]);

    const occurrence = {
      contextFields: { workspaceId: WORKSPACE_ID },
      properties: {
        success: true,
        url: 'https://example.com',
        webhookId: 'webhook-id',
        eventName: 'person.created',
      },
      occurredAt: new Date('2026-01-01T00:00:00.000Z'),
    };

    await service.emitWorkspaceEvents({
      event: 'webhookDelivered',
      occurrences: [occurrence, occurrence],
    });

    expect(ingest).toHaveBeenCalledTimes(1);
    expect(ingest.mock.calls[0][0]).toHaveLength(2);
    expect(add).toHaveBeenCalledTimes(2);
  });
});
