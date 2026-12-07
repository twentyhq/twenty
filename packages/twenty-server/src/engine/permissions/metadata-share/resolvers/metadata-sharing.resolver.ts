/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { AuthenticationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import {
  ShareableMetadataInput,
  MetadataSharingDTO,
} from 'src/engine/permissions/metadata-share/dtos/metadata-sharing.dto';
import { MetadataShareException } from 'src/engine/permissions/metadata-share/metadata-share.exception';
import { MetadataSharingService } from 'src/engine/permissions/metadata-share/services/metadata-sharing.service';
import { metadataShareGraphqlApiExceptionHandler } from 'src/engine/permissions/metadata-share/utils/metadata-share-graphql-api-exception-handler.util';

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: false,
      application: false,
    },
    requiredPermissionFlags: [],
    requiredFeatureFlags: [FeatureFlagKey.IS_METADATA_SHARING_ENABLED],
  }),
  CustomPermissionGuard,
)
export class MetadataSharingResolver {
  constructor(
    private readonly metadataSharingService: MetadataSharingService,
  ) {}

  @Query(() => MetadataSharingDTO)
  metadataSharing(@Args('metadata') metadata: ShareableMetadataInput) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.findMetadataSharing({
        metadata,
        authContext: this.getUserContext(),
      }),
    );
  }

  @Mutation(() => MetadataSharingDTO)
  setMetadataShare(
    @Args('metadata') metadata: ShareableMetadataInput,
    @Args('sharedWithUserWorkspaceId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    sharedWithUserWorkspaceId?: string | null,
    @Args('sharedWithRoleId', { type: () => UUIDScalarType, nullable: true })
    sharedWithRoleId?: string | null,
  ) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.setMetadataShare({
        metadata,
        sharedWithUserWorkspaceId,
        sharedWithRoleId,
        authContext: this.getUserContext(),
      }),
    );
  }

  @Mutation(() => MetadataSharingDTO)
  removeMetadataShare(
    @Args('metadata') metadata: ShareableMetadataInput,
    @Args('sharedWithUserWorkspaceId', {
      type: () => UUIDScalarType,
      nullable: true,
    })
    sharedWithUserWorkspaceId?: string | null,
    @Args('sharedWithRoleId', { type: () => UUIDScalarType, nullable: true })
    sharedWithRoleId?: string | null,
  ) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.removeMetadataShare({
        metadata,
        sharedWithUserWorkspaceId,
        sharedWithRoleId,
        authContext: this.getUserContext(),
      }),
    );
  }

  private async handleMetadataShareException(
    change: () => Promise<MetadataSharingDTO>,
  ): Promise<MetadataSharingDTO> {
    try {
      return await change();
    } catch (error) {
      if (error instanceof MetadataShareException) {
        metadataShareGraphqlApiExceptionHandler(error);
      }
      throw error;
    }
  }

  private getUserContext() {
    const authContext = getWorkspaceAuthContext();

    if (!isUserAuthContext(authContext)) {
      throw new AuthenticationError('User authentication required');
    }

    return authContext;
  }
}
