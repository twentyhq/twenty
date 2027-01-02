import { isDefined } from 'twenty-shared/utils';
import { getWidgetViewReferences } from 'src/engine/metadata-modules/page-layout-access/utils/get-widget-view-references.util';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import {
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';
import { type IframeMediaPermission } from 'twenty-shared/types';

import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type I18nContext } from 'src/engine/core-modules/i18n/types/i18n-context.type';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { IframeMediaPermissionDTO } from 'src/engine/core-modules/workspace/dtos/iframe-media-permission.dto';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { CreatePageLayoutWidgetInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/create-page-layout-widget.input';
import { UpdatePageLayoutWidgetInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/update-page-layout-widget.input';
import { PageLayoutWidgetDTO } from 'src/engine/metadata-modules/page-layout-widget/dtos/page-layout-widget.dto';
import { WidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/dtos/widget-configuration.interface';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { resolveEffectiveEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-entity-property.util';
import { PageLayoutGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/page-layout/utils/page-layout-graphql-api-exception.filter';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-read-access-policy.constant';
import { PAGE_LAYOUT_WIDGET_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-write-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@MetadataResolver(() => PageLayoutWidgetDTO)
@UseInterceptors(WorkspaceMigrationGraphqlApiExceptionInterceptor)
@UseFilters(PageLayoutGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
@UsePipes(ResolverValidationPipe)
export class PageLayoutWidgetResolver {
  constructor(
    private readonly pageLayoutAccessService: PageLayoutAccessService,
    private readonly pageLayoutWidgetService: PageLayoutWidgetService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
  ) {}

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationName(
    @Parent() widget: Pick<PageLayoutWidgetDTO, 'applicationId'>,
    @AuthWorkspace()
    workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<string | undefined> {
    const application =
      await this.pageLayoutWidgetService.findWidgetApplication({
        applicationId: widget.applicationId,
        workspaceId: workspace.id,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
        callingApplication,
      });

    return application?.name;
  }

  @ResolveField(() => [IframeMediaPermissionDTO], { nullable: true })
  @UseGuards(NoPermissionGuard)
  async applicationGrantedIframeMediaPermissions(
    @Parent() widget: Pick<PageLayoutWidgetDTO, 'applicationId'>,
    @AuthWorkspace()
    workspace: Pick<WorkspaceEntity, 'id' | 'workspaceCustomApplicationId'>,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<IframeMediaPermission[]> {
    const application =
      await this.pageLayoutWidgetService.findWidgetApplication({
        applicationId: widget.applicationId,
        workspaceId: workspace.id,
        workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
        callingApplication,
      });

    return application?.grantedIframeMediaPermissions ?? [];
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  async title(
    @Parent() widget: PageLayoutWidgetDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string> {
    const i18nContext =
      await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
        {
          applicationId: widget.applicationId,
          loaders: context.loaders,
          locale: context.req.locale,
          workspaceId: workspace.id,
        },
      );

    return resolveEffectiveEntityProperty({
      metadataName: 'pageLayoutWidget',
      baseValue: widget.title,
      overrides: widget.overrides,
      property: 'title',
      i18nContext,
    });
  }

  @Query(() => [PageLayoutWidgetDTO])
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY))
  async getPageLayoutWidgets(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('pageLayoutTabId', { type: () => String }) pageLayoutTabId: string,
  ): Promise<PageLayoutWidgetDTO[]> {
    return this.pageLayoutWidgetService.findByPageLayoutTabId({
      workspaceId: workspace.id,
      pageLayoutTabId,
    });
  }

  @Query(() => PageLayoutWidgetDTO)
  @UseGuards(AccessPolicyGuard(PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY))
  async getPageLayoutWidget(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutWidgetDTO> {
    return this.pageLayoutWidgetService.findByIdOrThrow({
      id,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => PageLayoutWidgetDTO)
  @UseGuards(
    AccessPolicyGuard(PAGE_LAYOUT_WIDGET_WRITE_ACCESS_POLICY),
    CustomPermissionGuard,
  )
  async createPageLayoutWidget(
    @Args('input') input: CreatePageLayoutWidgetInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutWidgetDTO> {
    await this.pageLayoutAccessService.assertCanUpdateOrThrow({
      workspaceId: workspace.id,
      pageLayoutTabIds: [input.pageLayoutTabId],
      viewReferences: getWidgetViewReferences([input]),
    });

    return this.pageLayoutWidgetService.create({
      input,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => PageLayoutWidgetDTO)
  @UseGuards(
    AccessPolicyGuard(PAGE_LAYOUT_WIDGET_WRITE_ACCESS_POLICY),
    CustomPermissionGuard,
  )
  async updatePageLayoutWidget(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: UpdatePageLayoutWidgetInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PageLayoutWidgetDTO> {
    await this.pageLayoutAccessService.assertCanUpdateOrThrow({
      workspaceId: workspace.id,
      pageLayoutTabIds: isDefined(input.pageLayoutTabId)
        ? [input.pageLayoutTabId]
        : [],
      pageLayoutWidgetIds: [id],
      viewReferences: getWidgetViewReferences([
        { id, configuration: input.configuration },
      ]),
    });

    return this.pageLayoutWidgetService.update({
      id,
      workspaceId: workspace.id,
      updateData: input,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard(PAGE_LAYOUT_WIDGET_WRITE_ACCESS_POLICY),
    CustomPermissionGuard,
  )
  async destroyPageLayoutWidget(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    await this.pageLayoutAccessService.assertCanUpdateOrThrow({
      workspaceId: workspace.id,
      pageLayoutWidgetIds: [id],
    });

    return this.pageLayoutWidgetService.destroy({
      id,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => WidgetConfiguration)
  @UseGuards(NoPermissionGuard)
  configuration(@Parent() widget: PageLayoutWidgetDTO) {
    return widget.configuration;
  }
}
