/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { AuthenticationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import {
  MetadataSharePrincipalInput,
  MetadataShareTargetInput,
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
      oauthClient: { withUser: true, withoutUser: false },
      application: { withUser: true, withoutUser: false },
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
  metadataSharing(@Args('target') target: MetadataShareTargetInput) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.findMetadataSharing({
        target,
        authContext: this.getUserContext(),
      }),
    );
  }

  @Mutation(() => MetadataSharingDTO)
  setMetadataShare(
    @Args('target') target: MetadataShareTargetInput,
    @Args('principal') principal: MetadataSharePrincipalInput,
  ) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.setMetadataShare({
        target,
        principal,
        authContext: this.getUserContext(),
      }),
    );
  }

  @Mutation(() => MetadataSharingDTO)
  removeMetadataShare(
    @Args('target') target: MetadataShareTargetInput,
    @Args('principal') principal: MetadataSharePrincipalInput,
  ) {
    return this.handleMetadataShareException(() =>
      this.metadataSharingService.removeMetadataShare({
        target,
        principal,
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
