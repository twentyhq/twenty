import { Injectable } from '@nestjs/common';

import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// TODO(@FelixMalfait): remove once 2.76 leaves the cross-upgrade window. Until
// the 2.76 runId command reaches a workspace, its turns have no runId column
@Injectable()
export class AgentTurnRunIdFenceService {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  async hasRunId(workspaceId: string): Promise<boolean> {
    const { flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatFieldMetadataMaps',
      ]);

    return isDefined(
      flatFieldMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.agentTurn.fields.runId.universalIdentifier
      ],
    );
  }

  async assertHasRunIdOrThrow(workspaceId: string): Promise<void> {
    if (!(await this.hasRunId(workspaceId))) {
      throw new AiException(
        'Agent runs are not available until this workspace finishes upgrading',
        AiExceptionCode.CHAT_UPGRADE_IN_PROGRESS,
      );
    }
  }
}
