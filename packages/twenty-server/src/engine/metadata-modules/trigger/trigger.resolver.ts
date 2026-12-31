import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Mutation, Parent, Query, ResolveField } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { ApplicationTargetArg } from 'src/engine/decorators/auth/application-target-arg.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { ApplicationTargetGuard } from 'src/engine/guards/application-target.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ConnectedAccountGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/connected-account/interceptors/connected-account-graphql-api-exception.interceptor';
import { TRIGGER_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-access-policy.constant';
import { TRIGGER_CREATE_DELETE_ACCESS_POLICY } from 'src/engine/metadata-modules/trigger/constants/trigger-create-delete-access-policy.constant';
import { CreateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/create-trigger.input';
import { DeleteTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/delete-trigger.input';
import { TriggerTargetArgs } from 'src/engine/metadata-modules/trigger/dtos/trigger-target.args';
import { TriggerDTO } from 'src/engine/metadata-modules/trigger/dtos/trigger.dto';
import { UpdateTriggerInput } from 'src/engine/metadata-modules/trigger/dtos/update-trigger.input';
import { TriggerGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/trigger/filters/trigger-graphql-api-exception.filter';
import { TriggerService } from 'src/engine/metadata-modules/trigger/services/trigger.service';
import { PermissionsGraphqlApiExceptionFilter } from 'src/engine/permissions/utils/permissions-graphql-api-exception.filter';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  ConnectedAccountGraphqlApiExceptionInterceptor,
)
@MetadataResolver(() => TriggerDTO)
@UseFilters(
  TriggerGraphqlApiExceptionFilter,
  ApplicationExceptionFilter,
  AuthGraphqlApiExceptionFilter,
  PermissionsGraphqlApiExceptionFilter,
)
@UsePipes(ResolverValidationPipe)
export class TriggerResolver {
  constructor(private readonly triggerService: TriggerService) {}

  @Query(() => [TriggerDTO], {
    description:
      'The triggers of one logic function, agent or workflow: pass exactly one id',
  })
  @UseGuards(AccessPolicyGuard(TRIGGER_ACCESS_POLICY))
  async triggers(
    @Args() targetIds: TriggerTargetArgs,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<TriggerDTO[]> {
    return this.triggerService.findTriggersOfTarget({
      targetIds,
      caller: { workspaceId, authContext, callingApplication },
    });
  }

  @Query(() => [TriggerDTO], {
    description:
      'The triggers an event starts, among those whose target the caller may read',
  })
  @UseGuards(AccessPolicyGuard(TRIGGER_ACCESS_POLICY))
  async triggersOfEvent(
    @Args('eventUniversalIdentifier', { type: () => UUIDScalarType })
    eventUniversalIdentifier: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<TriggerDTO[]> {
    return this.triggerService.findReadableTriggersOfEvent({
      eventUniversalIdentifier,
      caller: { workspaceId, authContext, callingApplication },
    });
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async targetName(
    @Parent() trigger: TriggerDTO,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<string | null> {
    return this.triggerService.findTargetName({
      targetIds: trigger,
      workspaceId,
    });
  }

  @Mutation(() => TriggerDTO)
  @UseGuards(AccessPolicyGuard(TRIGGER_CREATE_DELETE_ACCESS_POLICY))
  async createTrigger(
    @Args('input') input: CreateTriggerInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<TriggerDTO> {
    return this.triggerService.createTrigger({
      input,
      caller: { workspaceId, authContext, callingApplication },
    });
  }

  @Mutation(() => TriggerDTO)
  @UseGuards(AccessPolicyGuard(TRIGGER_ACCESS_POLICY), ApplicationTargetGuard)
  async updateTrigger(
    @ApplicationTargetArg<UpdateTriggerInput>('input', {
      kind: 'applicationOwnedEntity',
      metadataName: 'trigger',
      idKey: 'id',
      requireApplicationRegistrationOwnership: false,
    })
    input: UpdateTriggerInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<TriggerDTO> {
    return this.triggerService.updateTrigger({
      input,
      caller: { workspaceId, authContext, callingApplication },
    });
  }

  @Mutation(() => TriggerDTO)
  @UseGuards(AccessPolicyGuard(TRIGGER_CREATE_DELETE_ACCESS_POLICY))
  async deleteTrigger(
    @Args('input') { id }: DeleteTriggerInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<TriggerDTO> {
    return this.triggerService.deleteTrigger({
      id,
      caller: { workspaceId, authContext, callingApplication },
    });
  }
}
