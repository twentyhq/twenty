import { Injectable } from '@nestjs/common';

import { isStandardObject } from 'src/engine/metadata-modules/flat-object-metadata/utils/is-standard-object.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class CallObjectIdentityService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async isStandardCallObject({
    workspaceId,
    nameSingular,
  }: {
    workspaceId: string;
    nameSingular: 'callParticipant' | 'callTarget';
  }): Promise<boolean> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return isStandardObject({ flatObjectMetadataMaps, nameSingular });
  }
}
