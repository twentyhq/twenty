import { UseFilters, UseGuards } from '@nestjs/common';
import { Context, Parent, Query, ResolveField } from '@nestjs/graphql';

import { isNull } from '@sniptt/guards';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type I18nContext } from 'src/engine/core-modules/i18n/types/i18n-context.type';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { resolveEffectiveEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-entity-property.util';
import { PermissionFlagDTO } from 'src/engine/metadata-modules/permission-flag/dtos/permission-flag.dto';
import { PermissionFlagService } from 'src/engine/metadata-modules/permission-flag/permission-flag.service';

@MetadataResolver(() => PermissionFlagDTO)
@UseFilters(AuthGraphqlApiExceptionFilter)
export class PermissionFlagResolver {
  constructor(
    private readonly permissionFlagService: PermissionFlagService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
  ) {}

  @Query(() => [PermissionFlagDTO])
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
      // Agent and workflow step editors list grantable flags too, not only role settings
      requiredPermissionFlags: [],
    }),
  )
  async getPermissionFlags(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<PermissionFlagDTO[]> {
    return this.permissionFlagService.findAll(workspace.id);
  }

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  async label(
    @Parent() permissionFlag: PermissionFlagDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string> {
    return this.translate({
      permissionFlag,
      property: 'label',
      context,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async description(
    @Parent() permissionFlag: PermissionFlagDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    if (isNull(permissionFlag.description)) {
      return null;
    }

    return this.translate({
      permissionFlag,
      property: 'description',
      context,
      workspaceId: workspace.id,
    });
  }

  private async translate({
    permissionFlag,
    property,
    context,
    workspaceId,
  }: {
    permissionFlag: Pick<
      PermissionFlagDTO,
      'label' | 'description' | 'applicationId'
    >;
    property: 'label' | 'description';
    context: { loaders: IDataloaders } & I18nContext;
    workspaceId: string;
  }): Promise<string> {
    return resolveEffectiveEntityProperty({
      metadataName: 'permissionFlag',
      baseValue: permissionFlag[property],
      overrides: undefined,
      property,
      i18nContext:
        await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
          {
            applicationId: permissionFlag.applicationId,
            loaders: context.loaders,
            locale: context.req.locale,
            workspaceId,
          },
        ),
    });
  }
}
