import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { CoreEntityCacheService } from 'src/engine/core-entity-cache/services/core-entity-cache.service';

@Injectable()
export class SubscriberMembershipService {
  constructor(
    private readonly coreEntityCacheService: CoreEntityCacheService,
  ) {}

  // A subscription is only authenticated when it opens, and can outlive the membership
  async hasEnded(userWorkspaceId: string | undefined): Promise<boolean> {
    if (!isDefined(userWorkspaceId)) {
      return false;
    }

    const userWorkspace = await this.coreEntityCacheService.get(
      'userWorkspaceEntity',
      userWorkspaceId,
    );

    return !isDefined(userWorkspace) || isDefined(userWorkspace.suspendedAt);
  }
}
