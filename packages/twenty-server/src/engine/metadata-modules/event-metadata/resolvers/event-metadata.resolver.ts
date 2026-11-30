import { UseGuards } from '@nestjs/common';
import { Query } from '@nestjs/graphql';

import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { EventMetadataDTO } from 'src/engine/metadata-modules/event-metadata/dtos/event-metadata.dto';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Same readers as LOGIC_FUNCTION_READ_ACCESS_POLICY: API clients and apps build app event
// workflows too. Returns event definitions only, never occurrences or their data.
const EVENT_METADATA_READ_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: true,
      workspaceAgnostic: false,
    },
    apiKey: true,
    oauthClient: true,
    application: true,
  },
  requiredPermissionFlags: [],
};

@MetadataResolver(() => EventMetadataDTO)
export class EventMetadataResolver {
  constructor(private readonly workspaceCacheService: WorkspaceCacheService) {}

  @Query(() => [EventMetadataDTO])
  @UseGuards(AccessPolicyGuard(EVENT_METADATA_READ_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async findManyEventMetadata(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<EventMetadataDTO[]> {
    const { flatEventMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatEventMetadataMaps',
      ]);

    return Object.values(flatEventMetadataMaps.byUniversalIdentifier)
      .filter(isDefined)
      .map((flatEventMetadata) => ({
        id: flatEventMetadata.id,
        universalIdentifier: flatEventMetadata.universalIdentifier,
        applicationId: flatEventMetadata.applicationId,
        name: flatEventMetadata.name,
        label: flatEventMetadata.label,
        description: flatEventMetadata.description ?? null,
        icon: flatEventMetadata.icon ?? null,
        schema: flatEventMetadata.schema,
      }));
  }
}
