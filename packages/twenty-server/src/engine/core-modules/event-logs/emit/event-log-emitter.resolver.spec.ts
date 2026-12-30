import { Test, type TestingModule } from '@nestjs/testing';

import {
  EventLogEmitterException,
  EventLogEmitterExceptionCode,
} from 'src/engine/core-modules/event-logs/emit/event-log-emitter.exception';
import { type UserEntity } from 'src/engine/core-modules/user/user.entity';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';

import { EventLogEmitterResolver } from './event-log-emitter.resolver';

import { EventLogEmitterService } from './event-log-emitter.service';
import { AccessPolicyService } from 'src/engine/guards/access-policy/access-policy.service';

describe('EventLogEmitterResolver', () => {
  let resolver: EventLogEmitterResolver;
  let auditService: jest.Mocked<EventLogEmitterService>;

  beforeEach(async () => {
    auditService = {
      createContext: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventLogEmitterResolver,
        {
          provide: EventLogEmitterService,
          useValue: auditService,
        },
        { provide: AccessPolicyService, useValue: {} },
      ],
    }).compile();

    resolver = module.get<EventLogEmitterResolver>(EventLogEmitterResolver);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  it('should handle a valid pageview input', async () => {
    const mockInsertPageviewEvent = jest
      .fn()
      .mockResolvedValue('Pageview created');

    auditService.createContext.mockReturnValue({
      emitWorkspaceEvent: jest.fn(),
      createPageviewEvent: mockInsertPageviewEvent,
      insertWorkspaceEvent: jest.fn(),
      createObjectEvent: jest.fn(),
    });

    const input = {
      type: 'pageview' as const,
      name: 'Test Page',
      properties: {},
    };
    const result = await resolver.trackAnalytics(
      input,
      { id: 'workspace-1' } as WorkspaceEntity,
      { id: 'user-1' } as UserEntity,
    );

    expect(auditService.createContext).toHaveBeenCalledWith({
      workspaceId: 'workspace-1',
      userId: 'user-1',
    });
    expect(mockInsertPageviewEvent).toHaveBeenCalledWith('Test Page', {});
    expect(result).toBe('Pageview created');
  });

  it('should handle a valid track input', async () => {
    const mockInsertWorkspaceEvent = jest
      .fn()
      .mockResolvedValue('Track created');

    auditService.createContext.mockReturnValue({
      emitWorkspaceEvent: jest.fn(),
      insertWorkspaceEvent: mockInsertWorkspaceEvent,
      createObjectEvent: jest.fn(),
      createPageviewEvent: jest.fn(),
    });

    const input = {
      type: 'track' as const,
      event: 'Custom Domain Activated' as const,
      properties: {},
    };
    const result = await resolver.trackAnalytics(
      input,
      { id: 'workspace-2' } as WorkspaceEntity,
      { id: 'user-2' } as UserEntity,
    );

    expect(auditService.createContext).toHaveBeenCalledWith({
      workspaceId: 'workspace-2',
      userId: 'user-2',
    });
    expect(mockInsertWorkspaceEvent).toHaveBeenCalledWith(
      'Custom Domain Activated',
      {},
    );
    expect(result).toBe('Track created');
  });

  it('should handle object event creation', async () => {
    const mockInsertObjectEvent = jest
      .fn()
      .mockResolvedValue('Object event created');

    auditService.createContext.mockReturnValue({
      emitWorkspaceEvent: jest.fn(),
      insertWorkspaceEvent: jest.fn(),
      createObjectEvent: mockInsertObjectEvent,
      createPageviewEvent: jest.fn(),
    });

    const input = {
      event: 'Object Record Created' as const,
      recordId: 'test-record-id',
      objectMetadataId: 'test-object-metadata-id',
      properties: { additionalData: 'test-data' },
    };

    const result = await resolver.createObjectEvent(
      input,
      { id: 'workspace-3' } as WorkspaceEntity,
      { id: 'user-3' } as UserEntity,
    );

    expect(auditService.createContext).toHaveBeenCalledWith({
      workspaceId: 'workspace-3',
      userId: 'user-3',
    });

    expect(mockInsertObjectEvent).toHaveBeenCalledWith(
      'Object Record Created',
      {
        additionalData: 'test-data',
        recordId: 'test-record-id',
        objectMetadataId: 'test-object-metadata-id',
        isCustom: true,
      },
    );
    expect(result).toBe('Object event created');
  });

  it('should throw an EventLogEmitterException for invalid input', async () => {
    const invalidInput = { type: 'invalid' };

    await expect(
      resolver.trackAnalytics(invalidInput as any, undefined, undefined),
    ).rejects.toThrowError(
      new EventLogEmitterException(
        'Invalid analytics input',
        EventLogEmitterExceptionCode.INVALID_TYPE,
      ),
    );
  });

  it('should throw an EventLogEmitterException when workspace is missing for createObjectEvent', async () => {
    const input = {
      event: 'Object Record Created' as const,
      recordId: 'test-record-id',
      objectMetadataId: 'test-object-metadata-id',
    };

    await expect(
      resolver.createObjectEvent(input, undefined, undefined),
    ).rejects.toThrowError(
      new EventLogEmitterException(
        'Missing workspace',
        EventLogEmitterExceptionCode.INVALID_INPUT,
      ),
    );
  });
});
