import { InjectDataSource } from '@nestjs/typeorm';

import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource, type EntityManager, In, IsNull } from 'typeorm';

import {
  type MigrationCommandOptions,
  MigrationCommandRunner,
} from 'src/database/commands/command-runners/migration.command-runner';
import { OAuthApplicationCleanupException } from 'src/database/commands/oauth-application-cleanup/oauth-application-cleanup.exception';
import { type PerUrlApplication } from 'src/database/commands/oauth-application-cleanup/types/per-url-application.type';
import { findApplicationsOwnRoles } from 'src/database/commands/oauth-application-cleanup/utils/find-applications-own-roles.util';
import { findWorkspaceIdsWithConflictingOwnRoles } from 'src/database/commands/oauth-application-cleanup/utils/find-workspace-ids-with-conflicting-own-roles.util';
import { findWorkspaceIdsWithConflictingRoleAccess } from 'src/database/commands/oauth-application-cleanup/utils/find-workspace-ids-with-conflicting-role-access.util';
import { pickApplicationsTakingStoreCardIdentity } from 'src/database/commands/oauth-application-cleanup/utils/pick-applications-taking-store-card-identity.util';
import { type MarketplaceConnectListing } from 'src/engine/core-modules/application/application-marketplace/types/marketplace-connect-listing.type';
import { findMarketplaceConnectListing } from 'src/engine/core-modules/application/application-marketplace/utils/find-marketplace-connect-listing.util';
import { ALL_OAUTH_SCOPES } from 'src/engine/core-modules/application/application-oauth/constants/oauth-scopes';
import { VERIFIED_OAUTH_CLIENTS } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/constants/verified-oauth-clients.constant';
import { isVerifiedOAuthClientRegistration } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/is-verified-oauth-client-registration.util';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationService } from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ALL_FLAT_ENTITY_MAPS_PROPERTIES } from 'src/engine/metadata-modules/flat-entity/constant/all-flat-entity-maps-properties.constant';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Command({
  name: 'application:move-oauth-registrations-to-store-cards',
  description:
    'Move the registrations verified OAuth clients got for their URL onto the registration of their store card',
})
export class MoveOAuthRegistrationsToStoreCardsCommand extends MigrationCommandRunner {
  constructor(
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly applicationRegistrationService: ApplicationRegistrationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super();
  }

  protected override async runMigrationCommand(
    _passedParams: string[],
    options: MigrationCommandOptions,
  ): Promise<void> {
    const storeCards = [
      ...new Set(
        VERIFIED_OAUTH_CLIENTS.map(
          ({ universalIdentifier }) => universalIdentifier,
        ),
      ),
    ]
      .map(findMarketplaceConnectListing)
      .filter(isDefined);

    for (const storeCard of storeCards) {
      await this.moveRegistrationsToStoreCard({
        storeCard,
        isDryRun: options.dryRun ?? false,
      });
    }
  }

  private async moveRegistrationsToStoreCard({
    storeCard,
    isDryRun,
  }: {
    storeCard: MarketplaceConnectListing;
    isDryRun: boolean;
  }): Promise<void> {
    const perUrlRegistrations = await this.dataSource
      .getRepository(ApplicationRegistrationEntity)
      .find({
        select: { id: true, oAuthClientId: true },
        where: {
          oAuthClientId: In(
            VERIFIED_OAUTH_CLIENTS.filter(
              ({ universalIdentifier }) =>
                universalIdentifier === storeCard.universalIdentifier,
            )
              .map(
                ({ clientIdMetadataDocumentUrl }) =>
                  clientIdMetadataDocumentUrl,
              )
              .filter(isDefined),
          ),
          sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
          ownerWorkspaceId: IsNull(),
          createdByUserId: IsNull(),
          oAuthClientSecretHash: IsNull(),
        },
      });

    if (!isNonEmptyArray(perUrlRegistrations)) {
      this.logger.log(`${storeCard.name}: nothing to move`);

      return;
    }

    const perUrlRegistrationIds = perUrlRegistrations.map(({ id }) => id);

    if (isDryRun) {
      const plan = await this.planMove({
        entityManager: this.dataSource.manager,
        perUrlRegistrationIds,
        storeCard,
      });

      this.logPlan({ ...plan, storeCard, perUrlRegistrations, isDryRun });
      this.logConflicts({ ...plan, storeCard });

      return;
    }

    const storeCardRegistration =
      await this.applicationRegistrationService.findOrCreateBuiltInRegistrationOrThrow(
        {
          universalIdentifier: storeCard.universalIdentifier,
          name: storeCard.name,
          oAuthScopes: [...ALL_OAUTH_SCOPES],
        },
      );

    if (!isVerifiedOAuthClientRegistration(storeCardRegistration)) {
      throw new OAuthApplicationCleanupException({
        message: `The identifier of the ${storeCard.name} card is held by another registration`,
        code: 'STORE_CARD_IDENTIFIER_TAKEN',
      });
    }

    // A refresh needs the application to be on the registration its client resolves to, so both change at once
    const {
      perUrlApplications,
      applicationsTakingIdentity,
      conflictingWorkspaceIds,
    } = await this.dataSource.transaction(async (entityManager) => {
      const plan = await this.planMove({
        entityManager,
        perUrlRegistrationIds,
        storeCard,
      });

      if (isNonEmptyArray(plan.conflictingWorkspaceIds)) {
        return plan;
      }

      await entityManager.update(
        ApplicationEntity,
        { id: In(plan.applicationsTakingIdentity.map(({ id }) => id)) },
        {
          universalIdentifier: storeCard.universalIdentifier,
          name: storeCard.name,
        },
      );
      await entityManager.update(
        ApplicationEntity,
        { applicationRegistrationId: In(perUrlRegistrationIds) },
        { applicationRegistrationId: storeCardRegistration.id },
      );
      await entityManager.softDelete(ApplicationRegistrationEntity, {
        id: In(perUrlRegistrationIds),
      });

      return plan;
    });

    if (isNonEmptyArray(conflictingWorkspaceIds)) {
      this.logConflicts({ conflictingWorkspaceIds, storeCard });

      return;
    }

    this.logPlan({
      perUrlApplications,
      applicationsTakingIdentity,
      storeCard,
      perUrlRegistrations,
      isDryRun,
    });

    await this.recomputeCaches(perUrlApplications);
  }

  private async planMove({
    entityManager,
    perUrlRegistrationIds,
    storeCard,
  }: {
    entityManager: EntityManager;
    perUrlRegistrationIds: string[];
    storeCard: MarketplaceConnectListing;
  }): Promise<{
    perUrlApplications: PerUrlApplication[];
    applicationsTakingIdentity: PerUrlApplication[];
    conflictingWorkspaceIds: string[];
  }> {
    const perUrlApplications = await entityManager.find(ApplicationEntity, {
      select: { id: true, name: true, workspaceId: true, createdAt: true },
      where: { applicationRegistrationId: In(perUrlRegistrationIds) },
    });
    const storeCardApplications = await entityManager.find(ApplicationEntity, {
      select: { id: true, workspaceId: true },
      where: { universalIdentifier: storeCard.universalIdentifier },
    });
    const perUrlWorkspaceIds = new Set(
      perUrlApplications.map(({ workspaceId }) => workspaceId),
    );
    const mergingApplications = [
      ...perUrlApplications,
      ...storeCardApplications.filter(({ workspaceId }) =>
        perUrlWorkspaceIds.has(workspaceId),
      ),
    ];
    const roleApplications = await entityManager.find(RoleApplicationEntity, {
      where: {
        authorizedApplicationId: In(mergingApplications.map(({ id }) => id)),
      },
      relations: { role: true },
    });
    const ownRoles = await findApplicationsOwnRoles({
      entityManager,
      applicationIds: mergingApplications.map(({ id }) => id),
    });

    return {
      conflictingWorkspaceIds: [
        ...new Set([
          ...findWorkspaceIdsWithConflictingRoleAccess({
            applications: mergingApplications,
            roleApplications,
          }),
          ...findWorkspaceIdsWithConflictingOwnRoles({
            applications: mergingApplications,
            ownRoles,
          }),
        ]),
      ],
      perUrlApplications,
      applicationsTakingIdentity: pickApplicationsTakingStoreCardIdentity({
        perUrlApplications,
        workspaceIdsWithStoreCardApplication: new Set(
          storeCardApplications.map(({ workspaceId }) => workspaceId),
        ),
      }),
    };
  }

  // Clients resolve to one registration on the whole instance, so a single workspace cannot be left out
  private logConflicts({
    conflictingWorkspaceIds,
    storeCard,
  }: {
    conflictingWorkspaceIds: string[];
    storeCard: Pick<MarketplaceConnectListing, 'name'>;
  }): void {
    if (!isNonEmptyArray(conflictingWorkspaceIds)) {
      return;
    }

    this.logger.error(
      `${storeCard.name} cannot be moved: give its applications the same access in every role, and full access in their own, on workspace(s) ${conflictingWorkspaceIds.join(', ')} first`,
    );
  }

  private logPlan({
    perUrlApplications,
    applicationsTakingIdentity,
    storeCard,
    perUrlRegistrations,
    isDryRun,
  }: {
    perUrlApplications: PerUrlApplication[];
    applicationsTakingIdentity: PerUrlApplication[];
    storeCard: Pick<MarketplaceConnectListing, 'name'>;
    perUrlRegistrations: Pick<
      ApplicationRegistrationEntity,
      'id' | 'oAuthClientId'
    >[];
    isDryRun: boolean;
  }): void {
    const clientIds = perUrlRegistrations
      .map(({ oAuthClientId }) => oAuthClientId)
      .join(', ');

    this.logger.log(
      `${isDryRun ? '[DRY RUN] Would move' : 'Moved'} ${perUrlApplications.length} application(s) of ${clientIds} to the ${storeCard.name} card: ${applicationsTakingIdentity.length} take its identity, ${perUrlApplications.length - applicationsTakingIdentity.length} stay beside the one their workspace has`,
    );
  }

  private async recomputeCaches(
    applications: PerUrlApplication[],
  ): Promise<void> {
    const roleApplications = await this.dataSource
      .getRepository(RoleApplicationEntity)
      .find({
        select: { id: true, workspaceId: true },
        where: {
          authorizedApplicationId: In(applications.map(({ id }) => id)),
        },
      });

    // Until recomputed, a role that blocks or allows the application still knows its former identifier: those go first
    const workspaceIds = new Set([
      ...roleApplications.map(({ workspaceId }) => workspaceId),
      ...applications.map(({ workspaceId }) => workspaceId),
    ]);
    const failedWorkspaceIds: string[] = [];

    for (const workspaceId of workspaceIds) {
      try {
        await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
          'flatApplicationMaps',
        ]);
        await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
          ...ALL_FLAT_ENTITY_MAPS_PROPERTIES,
          'rolesAccess',
        ]);
      } catch (error) {
        failedWorkspaceIds.push(workspaceId);
        this.logger.error(
          `Failed to recompute the cache of workspace ${workspaceId}`,
          error,
        );
      }
    }

    if (isNonEmptyArray(failedWorkspaceIds)) {
      throw new OAuthApplicationCleanupException({
        message: `The move is done, but run cache:flush: ${failedWorkspaceIds.length} workspace(s) may still serve the former applications`,
        code: 'CACHE_RECOMPUTE_FAILED',
      });
    }
  }
}
