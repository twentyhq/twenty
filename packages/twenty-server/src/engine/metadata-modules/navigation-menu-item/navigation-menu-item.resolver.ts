import { UseGuards, UseInterceptors, UseFilters } from '@nestjs/common';
import {
  Args,
  Context,
  Mutation,
  Parent,
  Query,
  ResolveField,
} from '@nestjs/graphql';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { getWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type I18nContext } from 'src/engine/core-modules/i18n/types/i18n-context.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NAVIGATION_MENU_ITEM_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-read-access-policy.constant';
import { NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY } from 'src/engine/metadata-modules/navigation-menu-item/constants/navigation-menu-item-write-access-policy.constant';
import { CreateNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/create-navigation-menu-item.input';
import { NavigationMenuItemDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/navigation-menu-item.dto';
import { RecordIdentifierDTO } from 'src/engine/metadata-modules/navigation-menu-item/dtos/record-identifier.dto';
import { UpdateOneNavigationMenuItemInput } from 'src/engine/metadata-modules/navigation-menu-item/dtos/update-navigation-menu-item.input';
import { NavigationMenuItemGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/navigation-menu-item/interceptors/navigation-menu-item-graphql-api-exception.interceptor';
import { NavigationMenuItemService } from 'src/engine/metadata-modules/navigation-menu-item/navigation-menu-item.service';
import { resolveNavigationMenuItemParentIdAlias } from 'src/engine/metadata-modules/navigation-menu-item/utils/resolve-navigation-menu-item-parent-id-alias.util';
import { resolveEffectiveEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-entity-property.util';
import { WorkspaceMigrationGraphqlApiExceptionInterceptor } from 'src/engine/workspace-manager/workspace-migration/interceptors/workspace-migration-graphql-api-exception.interceptor';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findNavigationMenuItemRequiredApplicationIds } from 'src/engine/metadata-modules/navigation-menu-item/utils/find-navigation-menu-item-required-application-ids.util';

@UseInterceptors(
  WorkspaceMigrationGraphqlApiExceptionInterceptor,
  NavigationMenuItemGraphqlApiExceptionInterceptor,
)
@MetadataResolver(() => NavigationMenuItemDTO)
@UseFilters(AuthGraphqlApiExceptionFilter)
export class NavigationMenuItemResolver {
  constructor(
    private readonly navigationMenuItemService: NavigationMenuItemService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
    private readonly applicationAccessService: ApplicationAccessService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {}

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async name(
    @Parent() navigationMenuItem: NavigationMenuItemDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    if (!isNonEmptyString(navigationMenuItem.name)) {
      return navigationMenuItem.name ?? null;
    }

    return resolveEffectiveEntityProperty({
      metadataName: 'navigationMenuItem',
      baseValue: navigationMenuItem.name,
      // not overridable: renaming a folder edits the row itself
      overrides: undefined,
      property: 'name',
      i18nContext:
        await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
          {
            applicationId: navigationMenuItem.applicationId,
            loaders: context.loaders,
            locale: context.req.locale,
            workspaceId: workspace.id,
          },
        ),
    });
  }

  @Query(() => [NavigationMenuItemDTO])
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_READ_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async navigationMenuItems(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
  ): Promise<NavigationMenuItemDTO[]> {
    const [navigationMenuItems, { flatAgentMaps }] = await Promise.all([
      this.navigationMenuItemService.findAll({
        workspaceId: workspace.id,
        userWorkspaceId,
      }),
      this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps({
        workspaceId: workspace.id,
        flatMapsKeys: ['flatAgentMaps'],
      }),
    ]);

    return this.applicationAccessService.filterItemsRunningReachableApplications(
      {
        authContext,
        callingApplication,
        operation: 'read',
        items: navigationMenuItems,
        findRequiredApplicationIds: (navigationMenuItem) =>
          findNavigationMenuItemRequiredApplicationIds({
            navigationMenuItem,
            flatAgentMaps,
          }),
      },
    );
  }

  @Query(() => NavigationMenuItemDTO, { nullable: true })
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_READ_ACCESS_POLICY))
  async navigationMenuItem(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO | null> {
    return await this.navigationMenuItemService.findById({
      id,
      workspaceId: workspace.id,
      userWorkspaceId,
    });
  }

  @Mutation(() => [NavigationMenuItemDTO])
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async createManyNavigationMenuItems(
    @Args('inputs', { type: () => [CreateNavigationMenuItemInput] })
    inputs: CreateNavigationMenuItemInput[],
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<NavigationMenuItemDTO[]> {
    return await this.navigationMenuItemService.createMany({
      inputs: inputs.map(resolveNavigationMenuItemParentIdAlias),
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
      authContext,
    });
  }

  @Mutation(() => NavigationMenuItemDTO)
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async createNavigationMenuItem(
    @Args('input') input: CreateNavigationMenuItemInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<NavigationMenuItemDTO> {
    return await this.navigationMenuItemService.create({
      input: resolveNavigationMenuItemParentIdAlias(input),
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
      authContext,
    });
  }

  @Mutation(() => [NavigationMenuItemDTO])
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async updateManyNavigationMenuItems(
    @Args('inputs', { type: () => [UpdateOneNavigationMenuItemInput] })
    inputs: UpdateOneNavigationMenuItemInput[],
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO[]> {
    return await this.navigationMenuItemService.updateMany({
      inputs: inputs.map((input) => ({
        ...input,
        update: resolveNavigationMenuItemParentIdAlias(input.update),
      })),
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
    });
  }

  @Mutation(() => NavigationMenuItemDTO)
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async updateNavigationMenuItem(
    @Args('input') input: UpdateOneNavigationMenuItemInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO> {
    return await this.navigationMenuItemService.update({
      input: {
        ...resolveNavigationMenuItemParentIdAlias(input.update),
        id: input.id,
      },
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
    });
  }

  @Mutation(() => [NavigationMenuItemDTO])
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async deleteManyNavigationMenuItems(
    @Args('ids', { type: () => [UUIDScalarType] }) ids: string[],
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO[]> {
    return await this.navigationMenuItemService.deleteMany({
      ids,
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
    });
  }

  @Mutation(() => NavigationMenuItemDTO)
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async deleteNavigationMenuItem(
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO> {
    return await this.navigationMenuItemService.delete({
      id,
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
    });
  }

  @Mutation(() => [NavigationMenuItemDTO])
  @UseGuards(AccessPolicyGuard(NAVIGATION_MENU_ITEM_WRITE_ACCESS_POLICY))
  async resetNavigationMenuHomeToDefault(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId({ allowUndefined: true })
    userWorkspaceId: string | undefined,
  ): Promise<NavigationMenuItemDTO[]> {
    return await this.navigationMenuItemService.resetHomeToDefault({
      workspaceId: workspace.id,
      authUserWorkspaceId: userWorkspaceId,
    });
  }

  @ResolveField(() => RecordIdentifierDTO, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async targetRecordIdentifier(
    @Parent() navigationMenuItem: NavigationMenuItemDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RecordIdentifierDTO | null> {
    if (
      !isDefined(navigationMenuItem.targetRecordId) ||
      !isDefined(navigationMenuItem.targetObjectMetadataId)
    ) {
      return null;
    }

    const authContext = getWorkspaceAuthContext();

    return await this.navigationMenuItemService.findTargetRecord({
      targetRecordId: navigationMenuItem.targetRecordId,
      targetObjectMetadataId: navigationMenuItem.targetObjectMetadataId,
      workspaceId: workspace.id,
      authContext,
    });
  }
}
