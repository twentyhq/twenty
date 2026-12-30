import { UseGuards } from '@nestjs/common';
import { Context, Parent, Query, ResolveField } from '@nestjs/graphql';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { isApplicationInCallingApplicationScope } from 'src/engine/core-modules/application/utils/is-application-in-calling-application-scope.util';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type I18nContext } from 'src/engine/core-modules/i18n/types/i18n-context.type';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { type IDataloaders } from 'src/engine/dataloaders/dataloader.interface';
import { AllowSuspendedWorkspace } from 'src/engine/decorators/auth/allow-suspended-workspace.decorator';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthContext } from 'src/engine/decorators/auth/auth-context.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { ApplicationTranslationCatalogService } from 'src/engine/metadata-modules/application-translation-catalog/services/application-translation-catalog.service';
import { EventMetadataDTO } from 'src/engine/metadata-modules/event-metadata/dtos/event-metadata.dto';
import { StandardEventAccessService } from 'src/engine/metadata-modules/event-metadata/services/standard-event-access.service';
import { canEventStartTrigger } from 'src/engine/metadata-modules/event-metadata/utils/can-event-start-trigger.util';
import { resolveEffectiveEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-entity-property.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

// Mirrors LOGIC_FUNCTION_READ_ACCESS_POLICY and its app scoping; returns definitions only
const EVENT_METADATA_READ_ACCESS_POLICY: AccessPolicy = {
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
};

@MetadataResolver(() => EventMetadataDTO)
export class EventMetadataResolver {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationTranslationCatalogService: ApplicationTranslationCatalogService,
    private readonly standardEventAccessService: StandardEventAccessService,
  ) {}

  @ResolveField(() => String)
  @UseGuards(NoPermissionGuard)
  async label(
    @Parent() eventMetadata: EventMetadataDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string> {
    return this.resolveTranslatableProperty({
      eventMetadata,
      property: 'label',
      baseValue: eventMetadata.label,
      context,
      workspaceId: workspace.id,
    });
  }

  @ResolveField(() => String, { nullable: true })
  @UseGuards(NoPermissionGuard)
  async description(
    @Parent() eventMetadata: EventMetadataDTO,
    @Context() context: { loaders: IDataloaders } & I18nContext,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<string | null> {
    if (!isNonEmptyString(eventMetadata.description)) {
      return eventMetadata.description;
    }

    return this.resolveTranslatableProperty({
      eventMetadata,
      property: 'description',
      baseValue: eventMetadata.description,
      context,
      workspaceId: workspace.id,
    });
  }

  @Query(() => [EventMetadataDTO])
  @UseGuards(AccessPolicyGuard(EVENT_METADATA_READ_ACCESS_POLICY))
  @AllowSuspendedWorkspace()
  async findManyEventMetadata(
    @AuthWorkspace()
    { id: workspaceId, workspaceCustomApplicationId }: WorkspaceEntity,
    @AuthApplication({ allowUndefined: true })
    callingApplication: FlatApplication | undefined,
    @AuthContext() authContext: WorkspaceAuthContext,
  ): Promise<EventMetadataDTO[]> {
    const { flatEventMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatEventMetadataMaps',
      ]);
    const canCallerFollowEvent =
      await this.standardEventAccessService.buildCanCallerFollowEvent(
        authContext,
      );

    return Object.values(flatEventMetadataMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter((flatEventMetadata) =>
        isApplicationInCallingApplicationScope({
          callingApplication,
          applicationId: flatEventMetadata.applicationId,
          operation: 'read',
          workspaceCustomApplicationId,
        }),
      )
      .map((flatEventMetadata) => ({
        id: flatEventMetadata.id,
        universalIdentifier: flatEventMetadata.universalIdentifier,
        applicationId: flatEventMetadata.applicationId,
        name: flatEventMetadata.name,
        label: flatEventMetadata.label,
        description: flatEventMetadata.description ?? null,
        icon: flatEventMetadata.icon ?? null,
        schema: flatEventMetadata.schema,
        supportsTriggers: canEventStartTrigger(flatEventMetadata),
        canStartTrigger: canCallerFollowEvent(flatEventMetadata),
      }));
  }

  private async resolveTranslatableProperty({
    eventMetadata,
    property,
    baseValue,
    context,
    workspaceId,
  }: {
    eventMetadata: Pick<EventMetadataDTO, 'applicationId'>;
    property: 'label' | 'description';
    baseValue: string;
    context: { loaders: IDataloaders } & I18nContext;
    workspaceId: string;
  }): Promise<string> {
    return resolveEffectiveEntityProperty({
      metadataName: 'eventMetadata',
      baseValue,
      overrides: undefined,
      property,
      i18nContext:
        await this.applicationTranslationCatalogService.buildEffectiveEntityI18nContext(
          {
            applicationId: eventMetadata.applicationId,
            loaders: context.loaders,
            locale: context.req.locale,
            workspaceId,
          },
        ),
    });
  }
}
