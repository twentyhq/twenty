import { ForbiddenException, Injectable } from '@nestjs/common';

import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class TriggerToolAccessService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  // The agent tools need this flag, but one trigger tool serves every target, so its policy cannot require it
  async assertAgentToolsEnabledForTargetOrThrow({
    agentId,
    workspaceId,
  }: {
    agentId: FlatTrigger['agentId'] | undefined;
    workspaceId: string;
  }): Promise<void> {
    if (!isDefined(agentId)) {
      return;
    }

    const { featureFlagsMap } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['featureFlagsMap'],
    );

    if (featureFlagsMap[FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED] !== true) {
      throw new ForbiddenException(
        `Feature flag "${FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED}" is not enabled for this workspace`,
      );
    }
  }
}
