import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ApplicationExceptionFilter } from 'src/engine/core-modules/application/application-exception-filter';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { CreateViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/create-view-field.input';
import { DeleteViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/delete-view-field.input';
import { DestroyViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/destroy-view-field.input';
import { UpdateViewFieldInput } from 'src/engine/metadata-modules/view-field/dtos/inputs/update-view-field.input';
import { ViewFieldDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field.dto';
import { ViewFieldService } from 'src/engine/metadata-modules/view-field/services/view-field.service';
import { ViewGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/view/utils/view-graphql-api-exception.filter';
import { CreateViewChildEntityPermissionGuard } from 'src/engine/metadata-modules/view/guards/create-view-child-entity-permission.guard';
import { ViewChildEntityPermissionGuard } from 'src/engine/metadata-modules/view/guards/view-child-entity-permission.guard';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { VIEW_FIELD_ACCESS_POLICY } from 'src/engine/metadata-modules/view-field/constants/view-field-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver(() => ViewFieldDTO)
@UseFilters(
  ViewGraphqlApiExceptionFilter,
  AuthGraphqlApiExceptionFilter,
  ApplicationExceptionFilter,
)
@UseGuards(AccessPolicyGuard(VIEW_FIELD_ACCESS_POLICY))
export class ViewFieldResolver {
  constructor(
    private readonly viewFieldService: ViewFieldService,
    private readonly applicationService: ApplicationService,
  ) {}

  @Query(() => [ViewFieldDTO])
  async getViewFields(
    @Args('viewId', { type: () => String }) viewId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ViewFieldDTO[]> {
    return this.viewFieldService.findByViewId({
      workspaceId: workspace.id,
      viewId,
    });
  }

  @Query(() => ViewFieldDTO, { nullable: true })
  async getViewField(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ViewFieldDTO> {
    return this.viewFieldService.findByIdOrThrow({
      id,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => ViewFieldDTO)
  @UseGuards(ViewChildEntityPermissionGuard('viewField'))
  async updateViewField(
    @Args('input') updateViewFieldInput: UpdateViewFieldInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewFieldDTO> {
    return await this.viewFieldService.updateOne({
      updateViewFieldInput,
      workspaceId,
      authContext,
    });
  }

  @Mutation(() => ViewFieldDTO)
  @UseGuards(CreateViewChildEntityPermissionGuard)
  async createViewField(
    @Args('input') createViewFieldInput: CreateViewFieldInput,
    @Args('applicationId', { type: () => UUIDScalarType, nullable: true })
    applicationId: string | undefined,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewFieldDTO> {
    return await this.viewFieldService.createOne({
      createViewFieldInput,
      workspaceId,
      authContext,
      ownerFlatApplication:
        await this.applicationService.resolveWorkspaceApplicationTargetOrThrow({
          applicationId,
          authContext,
        }),
    });
  }

  @Mutation(() => [ViewFieldDTO])
  @UseGuards(CreateViewChildEntityPermissionGuard)
  async createManyViewFields(
    @Args('inputs', { type: () => [CreateViewFieldInput] })
    createViewFieldInputs: CreateViewFieldInput[],
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewFieldDTO[]> {
    return await this.viewFieldService.createMany({
      createViewFieldInputs,
      workspaceId,
      authContext,
    });
  }

  @Mutation(() => ViewFieldDTO)
  @UseGuards(ViewChildEntityPermissionGuard('viewField'))
  async deleteViewField(
    @Args('input') deleteViewFieldInput: DeleteViewFieldInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewFieldDTO> {
    return await this.viewFieldService.deleteOne({
      deleteViewFieldInput,
      workspaceId,
      authContext,
    });
  }

  @Mutation(() => ViewFieldDTO)
  @UseGuards(ViewChildEntityPermissionGuard('viewField'))
  async destroyViewField(
    @Args('input') destroyViewFieldInput: DestroyViewFieldInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewFieldDTO> {
    return await this.viewFieldService.destroyOne({
      destroyViewFieldInput,
      workspaceId,
      authContext,
    });
  }
}
