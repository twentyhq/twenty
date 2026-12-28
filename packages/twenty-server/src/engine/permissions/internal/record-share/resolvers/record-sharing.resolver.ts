import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { RecordShareAccessLevel } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import {
  RecordSharePrincipalInput,
  RecordSharingDTO,
} from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
import { PrincipalPermissionsReadService } from 'src/engine/permissions/principal-permissions-read.service';
import { RecordSharingReadService } from 'src/engine/permissions/internal/record-share/services/record-sharing-read.service';
import { RecordSharingWriteService } from 'src/engine/permissions/record-share/services/record-sharing-write.service';
import { RecordTargetInput } from 'src/engine/permissions/internal/record-permissions/dtos/record-target.input';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { runSharingRequest } from 'src/engine/permissions/internal/record-share/utils/run-sharing-request.util';

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard(RECORD_SHARING_ACCESS_POLICY),
  CustomPermissionGuard,
)
export class RecordSharingResolver {
  constructor(
    private readonly recordSharingWriteService: RecordSharingWriteService,
    private readonly recordSharingReadService: RecordSharingReadService,
    private readonly principalPermissionsReadService: PrincipalPermissionsReadService,
  ) {}

  @Query(() => RecordSharingDTO)
  recordSharing(@Args('target') target: RecordTargetInput) {
    return runSharingRequest(async (authContext) =>
      this.recordSharingReadService.findRecordSharingPanel({
        ...target,
        authContext,
        principals:
          await this.principalPermissionsReadService.resolvePermissionsPrincipals(
            { authContext },
          ),
      }),
    );
  }

  @Mutation(() => RecordSharingDTO)
  setRecordShare(
    @Args('target') target: RecordTargetInput,
    @Args('principal') principal: RecordSharePrincipalInput,
    @Args('accessLevel', { type: () => RecordShareAccessLevel })
    accessLevel: RecordShareAccessLevel,
  ) {
    return runSharingRequest((authContext) =>
      this.recordSharingWriteService.setShare({
        ...target,
        principal,
        accessLevel,
        authContext,
      }),
    );
  }

  @Mutation(() => RecordSharingDTO)
  removeRecordShare(
    @Args('target') target: RecordTargetInput,
    @Args('principal') principal: RecordSharePrincipalInput,
  ) {
    return runSharingRequest((authContext) =>
      this.recordSharingWriteService.removeShare({
        ...target,
        principal,
        authContext,
      }),
    );
  }
}
