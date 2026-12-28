/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { RecordTargetInput } from 'src/engine/permissions/internal/record-permissions/dtos/record-target.input';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { RecordSharingDTO } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
import { PrivateRecordWriteService } from 'src/engine/permissions/private-record/services/private-record-write.service';
import { runSharingRequest } from 'src/engine/permissions/internal/record-share/utils/run-sharing-request.util';

@MetadataResolver()
@UseGuards(
  AccessPolicyGuard(RECORD_SHARING_ACCESS_POLICY),
  CustomPermissionGuard,
)
export class PrivateRecordResolver {
  constructor(
    private readonly privateRecordWriteService: PrivateRecordWriteService,
  ) {}

  @Mutation(() => RecordSharingDTO)
  setRecordPrivate(
    @Args('target') target: RecordTargetInput,
    @Args('isPrivate', { type: () => Boolean }) isPrivate: boolean,
  ) {
    return runSharingRequest((authContext) =>
      this.privateRecordWriteService.setRecordPrivacy({
        ...target,
        isPrivate,
        authContext,
      }),
    );
  }
}
