/* @license Enterprise */

import { Test } from '@nestjs/testing';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { MetadataShareReachService } from 'src/engine/permissions/metadata-share/services/metadata-share-reach.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

it('resolves direct and role shares for different recipients from one cache read', async () => {
  const isFeatureEnabled = jest.fn().mockResolvedValue(true);
  const getOrRecompute = jest.fn().mockResolvedValue({
    flatMetadataShareMaps: {
      byId: {
        direct: { metadataName: 'workflow', metadataId: 'first' },
        role: { metadataName: 'workflow', metadataId: 'second' },
      },
      idsBySharedWithUserWorkspaceId: { jane: ['direct'] },
      idsBySharedWithRoleId: { sales: ['role'] },
    },
    userWorkspaceRoleMap: { jane: ['sales'], phil: ['sales'] },
  });
  const module = await Test.createTestingModule({
    providers: [
      MetadataShareReachService,
      { provide: FeatureFlagService, useValue: { isFeatureEnabled } },
      { provide: WorkspaceCacheService, useValue: { getOrRecompute } },
    ],
  }).compile();

  const service = module.get(MetadataShareReachService);
  const args = {
    workspaceId: 'workspace',
    metadataName: ShareableMetadataName.WORKFLOW,
  };
  const lookup = await service.buildSharedMetadataIdsLookup(args);

  expect(lookup?.('jane')).toEqual(new Set(['first', 'second']));
  expect(lookup?.('phil')).toEqual(new Set(['second']));
  expect(lookup?.('bob')).toEqual(new Set());

  isFeatureEnabled.mockResolvedValue(false);
  expect(await service.buildSharedMetadataIdsLookup(args)).toBeUndefined();
  expect(getOrRecompute).toHaveBeenCalledTimes(1);
});
