/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { SharedItemDTO } from 'src/engine/permissions/internal/metadata-share/dtos/shared-item.dto';
import { MetadataSharingService } from 'src/engine/permissions/internal/metadata-share/services/metadata-sharing.service';
import { RecordSharePrincipalInput } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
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
    requiredPermissionFlags: [PermissionFlagType.ROLES],
    requiredFeatureFlags: [FeatureFlagKey.IS_METADATA_SHARING_ENABLED],
  }),
)
export class SharedItemsResolver {
  constructor(
    private readonly metadataSharingService: MetadataSharingService,
  ) {}

  @Query(() => [SharedItemDTO])
  sharedItems(@Args('principal') principal: RecordSharePrincipalInput) {
    return runSharingRequest((authContext) =>
      this.metadataSharingService.findSharedItems({ principal, authContext }),
    );
  }
}
