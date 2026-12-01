import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { PAGE_LAYOUT_FILTER_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-filter/constants/page-layout-filter-read-access-policy.constant';
import { PAGE_LAYOUT_FILTER_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-filter/constants/page-layout-filter-write-access-policy.constant';
import { CreatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/create-page-layout-filter.input';
import { UpdatePageLayoutFilterInput } from 'src/engine/metadata-modules/page-layout-filter/dtos/inputs/update-page-layout-filter.input';
import { PageLayoutFilterDTO } from 'src/engine/metadata-modules/page-layout-filter/dtos/page-layout-filter.dto';
import { PageLayoutFilterService } from 'src/engine/metadata-modules/page-layout-filter/services/page-layout-filter.service';
import { PageLayoutGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/page-layout/utils/page-layout-graphql-api-exception.filter';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';

@MetadataResolver(() => PageLayoutFilterDTO)
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
@UseFilters(PageLayoutGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
@UsePipes(ResolverValidationPipe)
export class PageLayoutFilterResolver {
  constructor(
    private readonly pageLayoutFilterService: PageLayoutFilterService,
  ) {}

  @Query(() => [PageLayoutFilterDTO])
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_FILTER_READ_ACCESS_POLICY))
  async getPageLayoutFilters(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('pageLayoutId', { type: () => String }) pageLayoutId: string,
  ): Promise<PageLayoutFilterDTO[]> {
    return this.pageLayoutFilterService.findByPageLayoutId({
      workspaceId: workspace.id,
      pageLayoutId,
    });
  }

  @Query(() => PageLayoutFilterDTO)
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_FILTER_READ_ACCESS_POLICY))
  async getPageLayoutFilter(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutFilterDTO> {
    return this.pageLayoutFilterService.findByIdOrThrow({
      id,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => PageLayoutFilterDTO)
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_FILTER_WRITE_ACCESS_POLICY))
  async createPageLayoutFilter(
    @Args('input') input: CreatePageLayoutFilterInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutFilterDTO> {
    return this.pageLayoutFilterService.create({
      createPageLayoutFilterInput: input,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => PageLayoutFilterDTO)
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_FILTER_WRITE_ACCESS_POLICY))
  async updatePageLayoutFilter(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: UpdatePageLayoutFilterInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutFilterDTO> {
    return this.pageLayoutFilterService.update({
      id,
      workspaceId: workspace.id,
      updateData: input,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_FILTER_WRITE_ACCESS_POLICY))
  async destroyPageLayoutFilter(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    return this.pageLayoutFilterService.destroy({
      id,
      workspaceId: workspace.id,
    });
  }
}
