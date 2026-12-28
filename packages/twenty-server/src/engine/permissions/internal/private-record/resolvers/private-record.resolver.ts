/* @license Enterprise */

import { UseGuards } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { AuthenticationError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { RecordTargetInput } from 'src/engine/permissions/internal/record-permissions/dtos/record-target.input';
import { RECORD_SHARING_ACCESS_POLICY } from 'src/engine/permissions/internal/record-share/constants/record-sharing-access-policy.constant';
import { RecordSharingDTO } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
import { PrivateRecordWriteService } from 'src/engine/permissions/private-record/services/private-record-write.service';
import { RecordShareException } from 'src/engine/permissions/record-share/record-share.exception';
import { recordShareGraphqlApiExceptionHandler } from 'src/engine/permissions/record-share/utils/record-share-graphql-api-exception-handler.util';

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
  async setRecordPrivate(
    @Args('target') target: RecordTargetInput,
    @Args('isPrivate', { type: () => Boolean }) isPrivate: boolean,
  ) {
    const authContext = getWorkspaceAuthContext();

    if (!isUserAuthContext(authContext)) {
      throw new AuthenticationError('User authentication required');
    }

    try {
      return await this.privateRecordWriteService.setRecordPrivacy({
        ...target,
        isPrivate,
        authContext,
      });
    } catch (error) {
      if (error instanceof RecordShareException) {
        recordShareGraphqlApiExceptionHandler(error);
      }
      throw error;
    }
  }
}
