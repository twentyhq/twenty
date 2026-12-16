/* @license Enterprise */

import { Test } from '@nestjs/testing';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { MetadataShareReachService } from 'src/engine/permissions/metadata-share/services/metadata-share-reach.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

describe('MetadataShareReachService.getSharedUserWorkspaceIdsByMetadataId', () => {
  const isFeatureEnabled = jest.fn();
  const getOrRecompute = jest.fn();
  let service: MetadataShareReachService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [
        MetadataShareReachService,
        { provide: FeatureFlagService, useValue: { isFeatureEnabled } },
        { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
      ],
    }).compile();

    service = module.get(MetadataShareReachService);
  });

  it('combines direct and role readers only for the requested workflows', async () => {
    isFeatureEnabled.mockResolvedValue(true);
    getOrRecompute.mockResolvedValue({
      flatMetadataShareMaps: {
        byId: {
          direct: {
            metadataName: 'workflow',
            metadataId: 'first',
            sharedWithUserWorkspaceId: 'jane',
          },
          role: {
            metadataName: 'workflow',
            metadataId: 'first',
            sharedWithRoleId: 'sales',
          },
          second: {
            metadataName: 'workflow',
            metadataId: 'second',
            sharedWithUserWorkspaceId: 'tim',
          },
          other: {
            metadataName: 'workflow',
            metadataId: 'other',
            sharedWithRoleId: 'support',
          },
        },
      },
      userWorkspaceRoleMap: {
        jane: ['sales'],
        phil: ['sales'],
        bob: ['support'],
      },
    });

    const readers = await service.getSharedUserWorkspaceIdsByMetadataId({
      workspaceId: 'workspace',
      metadataName: 'workflow',
      metadataIds: new Set(['first', 'second']),
    });

    expect(readers).toEqual(
      new Map([
        ['first', new Set(['jane', 'phil'])],
        ['second', new Set(['tim'])],
      ]),
    );
    expect(getOrRecompute).toHaveBeenCalledTimes(1);
  });

  it('ignores existing shares when sharing is disabled', async () => {
    isFeatureEnabled.mockResolvedValue(false);
    getOrRecompute.mockClear();

    const readers = await service.getSharedUserWorkspaceIdsByMetadataId({
      workspaceId: 'workspace',
      metadataName: 'workflow',
      metadataIds: new Set(['first']),
    });

    expect(readers.size).toBe(0);
    expect(getOrRecompute).not.toHaveBeenCalled();
  });
});
