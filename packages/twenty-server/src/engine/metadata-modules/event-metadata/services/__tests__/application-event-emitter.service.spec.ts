import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { TriggerDispatchWorkspaceService } from 'src/engine/core-modules/trigger/services/trigger-dispatch.workspace-service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { ApplicationEventEmitterService } from 'src/engine/metadata-modules/event-metadata/services/application-event-emitter.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CONNECTION_EVENT_UNIVERSAL_IDENTIFIER =
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CONNECTED_ACCOUNT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const CONNECTED_ACCOUNT = {
  id: CONNECTED_ACCOUNT_ID,
  scope: 'WORKSPACE',
  userWorkspaceId: 'user-workspace-id',
  archivedAt: null,
};

describe('ApplicationEventEmitterService', () => {
  let dispatchAppEventOccurrence: jest.Mock;
  let findConnectionOfApplication: jest.Mock;
  let service: ApplicationEventEmitterService;

  beforeEach(async () => {
    dispatchAppEventOccurrence = jest.fn().mockResolvedValue(undefined);
    findConnectionOfApplication = jest
      .fn()
      .mockResolvedValue(CONNECTED_ACCOUNT);

    const module = await Test.createTestingModule({
      providers: [
        ApplicationEventEmitterService,
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn().mockResolvedValue({
              flatEventMetadataMaps: {
                byUniversalIdentifier: {
                  [EVENT_UNIVERSAL_IDENTIFIER]: {
                    universalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
                    applicationId: APPLICATION_ID,
                    name: 'messageAdded',
                    schema: {
                      type: 'object',
                      properties: { text: { type: 'string' } },
                    },
                  },
                  [CONNECTION_EVENT_UNIVERSAL_IDENTIFIER]: {
                    universalIdentifier: CONNECTION_EVENT_UNIVERSAL_IDENTIFIER,
                    applicationId: APPLICATION_ID,
                    name: 'messageReceived',
                    schema: {
                      type: 'object',
                      properties: {
                        connectedAccountId: {
                          type: 'string',
                          format: 'connection',
                        },
                      },
                      required: ['connectedAccountId'],
                    },
                  },
                },
                universalIdentifierById: {},
                universalIdentifiersByApplicationId: {
                  [APPLICATION_ID]: [
                    EVENT_UNIVERSAL_IDENTIFIER,
                    CONNECTION_EVENT_UNIVERSAL_IDENTIFIER,
                  ],
                },
              },
            }),
          },
        },
        {
          provide: TriggerDispatchWorkspaceService,
          useValue: { dispatchAppEventOccurrence },
        },
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: { findOne: findConnectionOfApplication },
        },
      ],
    }).compile();

    service = module.get(ApplicationEventEmitterService);
  });

  const emit = () =>
    service.emit({
      workspaceId: 'workspace-id',
      applicationId: APPLICATION_ID,
      event: 'messageAdded',
      properties: { text: 'Hello' },
    });

  it('should dispatch the occurrence once to the triggers of the workspace', async () => {
    const { id, occurredAt } = await emit();

    expect(dispatchAppEventOccurrence).toHaveBeenCalledTimes(1);
    expect(dispatchAppEventOccurrence).toHaveBeenCalledWith({
      workspaceId: 'workspace-id',
      emittingApplicationId: APPLICATION_ID,
      eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
      occurrence: {
        id,
        type: 'messageAdded',
        occurredAt,
        properties: { text: 'Hello' },
      },
      connectedAccount: undefined,
    });
  });

  it('should fail when the occurrence is refused', async () => {
    dispatchAppEventOccurrence.mockRejectedValue(new Error('Enqueue refused'));

    await expect(emit()).rejects.toThrow('Enqueue refused');
  });

  const emitConnectionEvent = () =>
    service.emit({
      workspaceId: 'workspace-id',
      applicationId: APPLICATION_ID,
      event: 'messageReceived',
      properties: { connectedAccountId: CONNECTED_ACCOUNT_ID },
    });

  it('should dispatch the occurrence with the connection the occurrence belongs to', async () => {
    await emitConnectionEvent();

    expect(findConnectionOfApplication).toHaveBeenCalledTimes(1);
    expect(findConnectionOfApplication).toHaveBeenCalledWith({
      where: {
        id: CONNECTED_ACCOUNT_ID,
        workspaceId: 'workspace-id',
        applicationId: APPLICATION_ID,
      },
      select: {
        id: true,
        scope: true,
        userWorkspaceId: true,
        archivedAt: true,
      },
    });
    expect(dispatchAppEventOccurrence).toHaveBeenCalledTimes(1);
    expect(dispatchAppEventOccurrence).toHaveBeenCalledWith(
      expect.objectContaining({
        connectedAccount: CONNECTED_ACCOUNT,
      }),
    );
  });

  it('should refuse a connection that is not one of the application', async () => {
    findConnectionOfApplication.mockResolvedValue(null);

    await expect(emitConnectionEvent()).rejects.toThrow(
      'must be a connection of this application',
    );

    expect(dispatchAppEventOccurrence).not.toHaveBeenCalled();
  });
});
