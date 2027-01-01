import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import { UseFilters, UseGuards, UsePipes } from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { ViewType } from 'twenty-shared/types';
import {
  hasObjectMetadataLabelPlaceholder,
  type MetadataLabelPlaceholderValues,
} from 'twenty-shared/i18n';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type I18nContext } from 'src/engine/core-modules/i18n/types/i18n-context.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { CustomPermissionGuard } from 'src/engine/guards/custom-permission.guard';
import { buildViewNameObjectLabels } from 'src/engine/metadata-modules/view/utils/build-view-name-object-labels.util';
import { resolveViewName } from 'src/engine/metadata-modules/view/utils/resolve-view-name.util';
import { ViewFieldGroupDTO } from 'src/engine/metadata-modules/view-field-group/dtos/view-field-group.dto';
import { ViewFieldDTO } from 'src/engine/metadata-modules/view-field/dtos/view-field.dto';
import { ViewFilterGroupDTO } from 'src/engine/metadata-modules/view-filter-group/dtos/view-filter-group.dto';
import { ViewFilterDTO } from 'src/engine/metadata-modules/view-filter/dtos/view-filter.dto';
import { ViewGroupDTO } from 'src/engine/metadata-modules/view-group/dtos/view-group.dto';
import { ViewSortDTO } from 'src/engine/metadata-modules/view-sort/dtos/view-sort.dto';
import { CreateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/create-view.input';
import { UpdateViewInput } from 'src/engine/metadata-modules/view/dtos/inputs/update-view.input';
import { UpsertViewWidgetInput } from 'src/engine/metadata-modules/view/dtos/inputs/upsert-view-widget.input';
import { ViewCallerPermissionsDTO } from 'src/engine/metadata-modules/view/dtos/view-caller-permissions.dto';
import { ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import { IS_CUSTOM_DEPRECATION_REASON } from 'src/engine/metadata-modules/utils/constants/is-custom-deprecation-reason.constant';
import { type ViewEntity } from 'src/engine/metadata-modules/view/entities/view.entity';
import { ViewWidgetUpsertService } from 'src/engine/metadata-modules/view/services/view-widget-upsert.service';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { ViewGraphqlApiExceptionFilter } from 'src/engine/metadata-modules/view/utils/view-graphql-api-exception.filter';
import { ViewPermissionGuard } from 'src/engine/metadata-modules/view/guards/view-permission.guard';
import { CreateViewPermissionGuard } from 'src/engine/metadata-modules/view/guards/create-view-permission.guard';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { VIEW_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-read-access-policy.constant';
import { VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-write-by-visibility-access-policy.constant';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@MetadataResolver(() => ViewDTO)
@UseFilters(ViewGraphqlApiExceptionFilter, AuthGraphqlApiExceptionFilter)
export class ViewResolver {
  constructor(
    private readonly pageLayoutAccessService: PageLayoutAccessService,
    private readonly viewService: ViewService,
    private readonly viewWidgetUpsertService: ViewWidgetUpsertService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
  ) {}

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  async name(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string> {
    const i18nContext =
      await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
        {
          applicationId: view.applicationId,
          loaders: context.loaders,
          locale: context.req.locale,
          workspaceId: workspace.id,
        },
      );

    return resolveViewName({
      view,
      objectLabelPlaceholderValues:
        await this.resolveObjectLabelPlaceholderValues({
          view,
          context,
          workspace,
        }),
      i18nContext,
    });
  }

  @ResolveField(() => Boolean, {
    deprecationReason: IS_CUSTOM_DEPRECATION_REASON,
  })
  @UseGuards(NoPermissionGuard)
  isCustom(
    @Parent() view: ViewDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): boolean {
    return view.applicationId === workspace.workspaceCustomApplicationId;
  }

  @ResolveField(() => ViewCallerPermissionsDTO)
  @UseGuards(NoPermissionGuard)
  async callerPermissions(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ViewCallerPermissionsDTO> {
    return context.loaders.viewCallerPermissionsLoader.load({
      workspaceId,
      view,
    });
  }

  // A workspace-custom view can point at a standard object, so the label resolves against the object's application
  private async resolveObjectLabelPlaceholderValues({
    view,
    context,
    workspace,
  }: {
    view: ViewDTO;
    context: { loaders: IDataloaders } & I18nContext;
    workspace: WorkspaceEntity;
  }): Promise<MetadataLabelPlaceholderValues | undefined> {
    if (!hasObjectMetadataLabelPlaceholder(view.name)) {
      return undefined;
    }

    const objectMetadata = await context.loaders.objectMetadataLoader.load({
      objectMetadataId: view.objectMetadataId,
      workspaceId: workspace.id,
    });

    if (!isDefined(objectMetadata)) {
      return undefined;
    }

    const objectI18nContext =
      await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
        {
          applicationId: objectMetadata.applicationId,
          loaders: context.loaders,
          locale: context.req.locale,
          workspaceId: workspace.id,
        },
      );

    return buildViewNameObjectLabels({
      viewName: view.name,
      objectMetadata,
      i18nContext: objectI18nContext,
    });
  }

  @Query(() => [ViewDTO])
  @UseGuards(AccessPolicyGuard(VIEW_READ_ACCESS_POLICY), CustomPermissionGuard)
  @AllowSuspendedWorkspace()
  async getViews(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('objectMetadataId', { type: () => String, nullable: true })
    objectMetadataId?: string,
    @Args('viewTypes', { type: () => [ViewType], nullable: true })
    viewTypes?: ViewType[],
  ): Promise<ViewDTO[]> {
    if (objectMetadataId) {
      return this.viewService.findByObjectMetadataId(
        workspace.id,
        objectMetadataId,
        viewTypes,
      );
    }

    return this.viewService.findByWorkspaceId(workspace.id, viewTypes);
  }

  @Query(() => ViewDTO, { nullable: true })
  @UseGuards(AccessPolicyGuard(VIEW_READ_ACCESS_POLICY))
  async getView(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<ViewDTO> {
    return this.viewService.findByIdVisibleToCallerOrThrow({
      id,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => ViewDTO)
  @UseGuards(
    AccessPolicyGuard(VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY),
    CreateViewPermissionGuard,
  )
  async createView(
    @Args('input') input: CreateViewInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewDTO> {
    return await this.viewService.createOne({
      createViewInput: input,
      workspaceId: workspace.id,
      authContext,
    });
  }

  @Mutation(() => ViewDTO)
  @UseGuards(
    AccessPolicyGuard(VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY),
    ViewPermissionGuard(ItemPermissionFlag.VIEW_UPDATE),
  )
  @UsePipes(ResolverValidationPipe)
  async updateView(
    @Args('id', { type: () => String }) id: string,
    @Args('input') input: UpdateViewInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<ViewDTO> {
    return await this.viewService.updateOne({
      updateViewInput: { ...input, id },
      workspaceId: workspace.id,
      authContext,
    });
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard(VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY),
    ViewPermissionGuard(ItemPermissionFlag.VIEW_DELETE),
  )
  async deleteView(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<boolean> {
    const deletedView = await this.viewService.deleteOne({
      deleteViewInput: { id },
      workspaceId: workspace.id,
      authContext,
    });

    return isDefined(deletedView);
  }

  @Mutation(() => Boolean)
  @UseGuards(
    AccessPolicyGuard(VIEW_WRITE_BY_VISIBILITY_ACCESS_POLICY),
    ViewPermissionGuard(ItemPermissionFlag.VIEW_DELETE),
  )
  async destroyView(
    @Args('id', { type: () => String }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<boolean> {
    const deletedView = await this.viewService.destroyOne({
      destroyViewInput: { id },
      workspaceId: workspace.id,
      authContext,
    });

    return isDefined(deletedView);
  }

  @Mutation(() => ViewDTO)
  @UseGuards(
    AccessPolicyGuard({
      authPrincipals: {
        userSession: {
          standard: true,
          impersonated: true,
          playground: true,
          workspaceAgnostic: false,
        },
        apiKey: true,
        oauthClient: true,
        application: true,
      },
      requiredPermissionFlags: [],
    }),
    CustomPermissionGuard,
  )
  @UsePipes(ResolverValidationPipe)
  async upsertViewWidget(
    @Args('input') input: UpsertViewWidgetInput,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ViewEntity> {
    await this.pageLayoutAccessService.assertCanUpdateWidgetViewOrThrow({
      widgetId: input.widgetId,
      workspaceId,
    });

    return await this.viewWidgetUpsertService.upsertViewWidget({
      input,
      workspaceId,
    });
  }

  @ResolveField(() => [ViewFieldDTO])
  @UseGuards(NoPermissionGuard)
  async viewFields(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewFieldsByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }

  @ResolveField(() => [ViewFilterDTO])
  @UseGuards(NoPermissionGuard)
  async viewFilters(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewFiltersByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }

  @ResolveField(() => [ViewFilterGroupDTO])
  @UseGuards(NoPermissionGuard)
  async viewFilterGroups(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewFilterGroupsByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }

  @ResolveField(() => [ViewSortDTO])
  @UseGuards(NoPermissionGuard)
  async viewSorts(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewSortsByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }

  @ResolveField(() => [ViewGroupDTO])
  @UseGuards(NoPermissionGuard)
  async viewGroups(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewGroupsByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }

  @ResolveField(() => [ViewFieldGroupDTO])
  @UseGuards(NoPermissionGuard)
  async viewFieldGroups(
    @Parent() view: ViewDTO,
    @Context() context: { loaders: IDataloaders },
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return context.loaders.viewFieldGroupsByViewIdLoader.load({
      workspaceId: workspace.id,
      viewId: view.id,
    });
  }
}
