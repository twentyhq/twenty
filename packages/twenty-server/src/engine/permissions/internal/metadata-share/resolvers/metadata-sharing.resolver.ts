/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import {
  MetadataSharingDTO,
  ShareableMetadataInput,
} from 'src/engine/permissions/internal/metadata-share/dtos/metadata-sharing.dto';
import { MetadataSharingEntitlementService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing-entitlement.service';
import { MetadataSharingService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing.service';
import { MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { RecordSharePrincipalInput } from 'src/engine/permissions/record-share/dtos/record-sharing.dto';
import { runSharingRequest } from 'src/engine/permissions/internal/record-share/utils/run-sharing-request.util';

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
    private readonly metadataSharingEntitlementService: MetadataSharingEntitlementService,
  ) {}

  @Query(() => MetadataSharingDTO)
  metadataSharing(@Args('metadata') metadata: ShareableMetadataInput) {
    return runSharingRequest((authContext) =>
      this.metadataSharingService.findMetadataSharing({
        metadata,
        authContext,
      }),
    );
  }

  @Mutation(() => MetadataSharingDTO)
  setMetadataShare(
    @Args('metadata') metadata: ShareableMetadataInput,
    @Args('principal') principal: RecordSharePrincipalInput,
    @Args('accessLevel', { type: () => MetadataShareAccessLevel })
    accessLevel: MetadataShareAccessLevel,
  ) {
    return runSharingRequest(async (authContext) => {
      await this.metadataSharingEntitlementService.assertCanShareMetadataOrThrow(
        authContext.workspace.id,
      );

      return this.metadataSharingService.setMetadataShare({
        metadata,
        principal,
        accessLevel,
        authContext,
      });
    });
  }

  @Mutation(() => MetadataSharingDTO)
  removeMetadataShare(
    @Args('metadata') metadata: ShareableMetadataInput,
    @Args('principal') principal: RecordSharePrincipalInput,
  ) {
    return runSharingRequest((authContext) =>
      this.metadataSharingService.removeMetadataShare({
        metadata,
        principal,
        authContext,
      }),
    );
  }
}
