import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { AppEventTriggerService } from 'src/engine/core-modules/logic-function/logic-function-trigger/triggers/app-event/app-event-trigger.service';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { AgentAppEventTriggerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-app-event-trigger.service';
import { ApplicationEventEmitterService } from 'src/engine/metadata-modules/event-metadata/services/application-event-emitter.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkflowAppEventTriggerWorkspaceService } from 'src/modules/workflow/workflow-trigger/automated-trigger/workspace-services/workflow-app-event-trigger.workspace-service';

const APPLICATION_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const EVENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const CONNECTION_EVENT_UNIVERSAL_IDENTIFIER =
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const CONNECTED_ACCOUNT_ID = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';

describe('ApplicationEventEmitterService', () => {
  let triggerLogicFunctions: jest.Mock;
  let triggerAgents: jest.Mock;
  let triggerWorkflows: jest.Mock;
  let findConnectedAccount: jest.Mock;
  let service: ApplicationEventEmitterService;

  beforeEach(async () => {
    triggerLogicFunctions = jest.fn().mockResolvedValue(undefined);
    triggerAgents = jest.fn().mockResolvedValue(undefined);
    triggerWorkflows = jest.fn().mockResolvedValue(undefined);
    findConnectedAccount = jest
      .fn()
      .mockResolvedValue({ id: CONNECTED_ACCOUNT_ID, archivedAt: null });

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
          provide: AppEventTriggerService,
          useValue: { triggerLogicFunctions },
        },
        { provide: AgentAppEventTriggerService, useValue: { triggerAgents } },
        {
          provide: WorkflowAppEventTriggerWorkspaceService,
          useValue: { triggerWorkflows },
        },
        {
          provide: getRepositoryToken(ConnectedAccountEntity),
          useValue: { findOne: findConnectedAccount },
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

  it('should deliver the occurrence to every receiver', async () => {
    const { id } = await emit();

    for (const trigger of [
      triggerLogicFunctions,
      triggerAgents,
      triggerWorkflows,
    ]) {
      expect(trigger).toHaveBeenCalledWith(
        expect.objectContaining({
          eventUniversalIdentifier: EVENT_UNIVERSAL_IDENTIFIER,
          occurrence: expect.objectContaining({ id, type: 'messageAdded' }),
        }),
      );
    }
  });

  it('should still reach agents and workflows when logic functions refuse, then fail', async () => {
    triggerLogicFunctions.mockRejectedValue(new Error('Enqueue refused'));

    await expect(emit()).rejects.toThrow('Enqueue refused');

    expect(triggerAgents).toHaveBeenCalledTimes(1);
    expect(triggerWorkflows).toHaveBeenCalledTimes(1);
  });

  const emitConnectionEvent = () =>
    service.emit({
      workspaceId: 'workspace-id',
      applicationId: APPLICATION_ID,
      event: 'messageReceived',
      properties: { connectedAccountId: CONNECTED_ACCOUNT_ID },
    });

  it('should hand workflows the connection the occurrence belongs to', async () => {
    await emitConnectionEvent();

    expect(findConnectedAccount).toHaveBeenCalledTimes(1);
    expect(findConnectedAccount).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: CONNECTED_ACCOUNT_ID,
          workspaceId: 'workspace-id',
          applicationId: APPLICATION_ID,
        },
      }),
    );
    expect(triggerWorkflows).toHaveBeenCalledTimes(1);
    expect(triggerWorkflows).toHaveBeenCalledWith(
      expect.objectContaining({
        connectedAccountId: CONNECTED_ACCOUNT_ID,
        isConnectedAccountArchived: false,
      }),
    );
  });

  it('should tell workflows when the connection is archived', async () => {
    findConnectedAccount.mockResolvedValue({
      id: CONNECTED_ACCOUNT_ID,
      archivedAt: new Date(),
    });

    await emitConnectionEvent();

    expect(triggerWorkflows).toHaveBeenCalledWith(
      expect.objectContaining({ isConnectedAccountArchived: true }),
    );
  });

  it('should refuse a connection that is not one of the application', async () => {
    findConnectedAccount.mockResolvedValue(null);

    await expect(emitConnectionEvent()).rejects.toThrow(
      'must be a connection of this application',
    );

    expect(triggerWorkflows).not.toHaveBeenCalled();
  });
});
