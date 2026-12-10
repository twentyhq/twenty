import { UseFilters, UseGuards } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { isDefined } from 'class-validator';

import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { CreateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/create-view-sort.input';
import { UpdateViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/update-view-sort.input';
import { ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';
import { ViewSortService } from 'src/engine/metadata-modules/view-sort/services/view-sort.service';
import { ViewGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/view/utils/view-graphql-api-exception.filter';
import { DeleteViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/delete-view-sort.input';
import { DestroyViewSortInput } from 'src/engine/metadata-modules/view-sort/dtos/inputs/destroy-view-sort.input';
import { CreateViewChildEntityPermissionGuard } from 'src/engine/metadata-modules/view/guards/create-view-child-entity-permission.guard';
import { ViewChildEntityPermissionGuard } from 'src/engine/metadata-modules/view/guards/view-child-entity-permission.guard';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { VIEW_SORT_ACCESS_POLICY } from 'src/engine/metadata-modules/view-sort/constants/view-sort-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@MetadataResolver(() => ViewSortDTO)
@UseFilters(ViewGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
@UseGuards(AccessPolicyGuard(VIEW_SORT_ACCESS_POLICY))
export class ViewSortResolver {
  constructor(private readonly viewSortService: ViewSortService) {}

  @Query(() => [ViewSortDTO])
  async getViewSorts(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('viewId', { type: () => String, nullable: true })
    viewId?: string,
  ): Promise<ViewSortDTO[]> {
    if (viewId) {
      return this.viewSortService.findByViewId({
        workspaceId: workspace.id,
        viewId,
      });
    }

    return this.viewSortService.findByWorkspaceId({
      workspaceId: workspace.id,
    });
  }

  @Query(() => ViewSortDTO, { nullable: true })
  async getViewSort(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ViewSortDTO> {
    return this.viewSortService.findByIdOrThrow({
      id,
      workspaceId,
    });
  }

  @Mutation(() => ViewSortDTO)
  @UseGuards(CreateViewChildEntityPermissionGuard)
  async createViewSort(
    @Args('input') createViewSortInput: CreateViewSortInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewSortDTO> {
    return this.viewSortService.createOne({
      createViewSortInput,
      workspaceId,
      authContext,
    });
  }

  @Mutation(() => ViewSortDTO)
  @UseGuards(ViewChildEntityPermissionGuard('viewSort'))
  async updateViewSort(
    @Args('input') updateViewSortInput: UpdateViewSortInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewSortDTO> {
    return this.viewSortService.updateOne({
      updateViewSortInput,
      workspaceId,
      authContext,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(ViewChildEntityPermissionGuard('viewSort'))
  async deleteViewSort(
    @Args('input') deleteViewSortInput: DeleteViewSortInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<boolean> {
    const deletedViewSort = await this.viewSortService.deleteOne({
      deleteViewSortInput,
      workspaceId,
      authContext,
    });

    return isDefined(deletedViewSort);
  }

  @Mutation(() => Boolean)
  @UseGuards(ViewChildEntityPermissionGuard('viewSort'))
  async destroyViewSort(
    @Args('input') destroyViewSortInput: DestroyViewSortInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<boolean> {
    const destroyedViewSort = await this.viewSortService.destroyOne({
      destroyViewSortInput,
      workspaceId,
      authContext,
    });

    return isDefined(destroyedViewSort);
  }
}
