import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import ms from 'ms';
import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import {
  DataSource,
  type EntityManager,
  In,
  IsNull,
  Repository,
} from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import {
  type RunOnWorkspaceArgs,
  type WorkspaceCommandOptions,
} from 'src/database/commands/command-runners/workspace.command-runner';
import { OAuthApplicationCleanupException } from 'src/database/commands/oauth-application-cleanup/oauth-application-cleanup.exception';
import { findApplicationIdsUsedByAutomations } from 'src/database/commands/oauth-application-cleanup/utils/find-application-ids-used-by-automations.util';
import { findApplicationsOwnRoles } from 'src/database/commands/oauth-application-cleanup/utils/find-applications-own-roles.util';
import { findReferencedApplicationIds } from 'src/database/commands/oauth-application-cleanup/utils/find-referenced-application-ids.util';
import { isDuplicableOAuthApplication } from 'src/database/commands/oauth-application-cleanup/utils/is-duplicable-oauth-application.util';
import { isOAuthApplicationUnreachable } from 'src/database/commands/oauth-application-cleanup/utils/is-oauth-application-unreachable.util';
import { CreateApplicationAuthorizationCoreTableFastInstanceCommand } from 'src/database/commands/upgrade-version-command/2-27/2-27-instance-command-fast-1785681272278-create-application-authorization-core-table';
import { ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { getRegisteredInstanceCommandMetadata } from 'src/engine/core-modules/upgrade/decorators/registered-instance-command.decorator';
import { UpgradeMigrationEntity } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { RoleEntity } from 'src/engine/metadata-modules/role/role.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const buildCreateAuthorizationTableCommandName = (): string => {
  const { name } = CreateApplicationAuthorizationCoreTableFastInstanceCommand;
  const metadata = getRegisteredInstanceCommandMetadata(
    CreateApplicationAuthorizationCoreTableFastInstanceCommand,
  );

  return `${metadata?.version}_${name}_${metadata?.timestamp}`;
};

@Command({
  name: 'workspace:delete-unreachable-oauth-applications',
  description:
    'Delete the applications of self-registered OAuth clients that no member can use without signing in again',
})
export class DeleteUnreachableOAuthApplicationsCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    @InjectDataSource()
    private readonly coreDataSource: DataSource,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    @InjectRepository(ApplicationAuthorizationEntity)
    private readonly applicationAuthorizationRepository: Repository<ApplicationAuthorizationEntity>,
    @InjectRepository(UpgradeMigrationEntity)
    private readonly upgradeMigrationRepository: Repository<UpgradeMigrationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly twentyConfigService: TwentyConfigService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super(workspaceIteratorService);
  }

  override async run(
    passedParams: string[],
    options: WorkspaceCommandOptions,
  ): Promise<void> {
    await this.assertAuthorizationsCoverEveryRefreshTokenOrThrow();

    await super.run(passedParams, options);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const applications =
      await this.findUnreachableApplicationsInWorkspace(workspaceId);

    if (!isNonEmptyArray(applications)) {
      return;
    }

    const applicationIds = applications.map(({ id }) => id);
    const [
      referencedApplicationIds,
      restrictedApplicationIds,
      automationApplicationIds,
    ] = await Promise.all([
      findReferencedApplicationIds({
        dataSource: this.coreDataSource,
        applicationIds,
        workspaceId,
      }),
      this.findApplicationIdsRestrictedByRole({
        entityManager: this.coreDataSource.manager,
        applicationIds,
        workspaceId,
      }),
      findApplicationIdsUsedByAutomations({
        entityManager: this.coreDataSource.manager,
        applicationIds,
        workspaceId,
      }),
    ]);

    for (const application of applications) {
      const { id, name, universalIdentifier } = application;
      const label = `"${name}" (${id}) on workspace ${workspaceId}`;

      if (referencedApplicationIds.has(id)) {
        this.logger.log(`Kept ${label}: other data belongs to it`);
        continue;
      }

      if (restrictedApplicationIds.has(id)) {
        this.logger.log(`Kept ${label}: a role blocks or limits it`);
        continue;
      }

      if (automationApplicationIds.has(id)) {
        this.logger.log(
          `Kept ${label}: a workflow or a conversation trigger runs through it`,
        );
        continue;
      }

      if (options.dryRun) {
        this.logger.log(`[DRY RUN] Would delete ${label}`);
        continue;
      }

      try {
        await this.applicationService.delete({
          universalIdentifier,
          workspaceId,
          assertDeletable: async (entityManager) => {
            await this.lockAndAssertStillDeletableOrThrow({
              entityManager,
              application,
            });
            await this.deleteOwnRole({ entityManager, applicationId: id });
          },
        });
        await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
          'flatRoleMaps',
          'flatRoleTargetMaps',
          'rolesPermissions',
        ]);
      } catch (error) {
        if (
          error instanceof OAuthApplicationCleanupException &&
          error.code === 'APPLICATION_IN_USE'
        ) {
          this.logger.log(`Kept ${label}: ${error.message}`);
          continue;
        }

        throw error;
      }

      this.logger.log(`Deleted ${label}`);
    }
  }

  private async deleteOwnRole({
    entityManager,
    applicationId,
  }: {
    entityManager: EntityManager;
    applicationId: string;
  }): Promise<void> {
    const ownRoles = await findApplicationsOwnRoles({
      entityManager,
      applicationIds: [applicationId],
    });

    await entityManager.delete(RoleEntity, {
      id: In(ownRoles.map(({ roleId }) => roleId)),
    });
  }

  // Both locks are needed: a sign-in updates the member's authorization, or inserts one that references the application
  private async lockAndAssertStillDeletableOrThrow({
    entityManager,
    application: { id, workspaceId, createdAt },
  }: {
    entityManager: EntityManager;
    application: Pick<ApplicationEntity, 'id' | 'workspaceId' | 'createdAt'>;
  }): Promise<void> {
    await entityManager.findOne(ApplicationEntity, {
      select: { id: true },
      where: { id, workspaceId },
      lock: { mode: 'pessimistic_write' },
    });

    const authorizations = await entityManager.find(
      ApplicationAuthorizationEntity,
      {
        select: { id: true, lastUsedAt: true, revokedAt: true },
        where: { applicationId: id },
        lock: { mode: 'pessimistic_write' },
      },
    );

    // Keeps an admin from limiting the role between the check and the deletion
    await entityManager.find(RoleEntity, {
      select: { id: true },
      where: {
        id: In(
          (
            await findApplicationsOwnRoles({
              entityManager,
              applicationIds: [id],
            })
          ).map(({ roleId }) => roleId),
        ),
      },
      lock: { mode: 'pessimistic_write' },
    });

    const restrictedApplicationIds =
      await this.findApplicationIdsRestrictedByRole({
        entityManager,
        applicationIds: [id],
        workspaceId,
      });
    const automationApplicationIds = await findApplicationIdsUsedByAutomations({
      entityManager,
      applicationIds: [id],
      workspaceId,
    });

    if (
      restrictedApplicationIds.has(id) ||
      automationApplicationIds.has(id) ||
      !isOAuthApplicationUnreachable({
        applicationCreatedAt: createdAt,
        authorizations,
        refreshTokenCutoff: this.getRefreshTokenCutoff(),
      })
    ) {
      throw new OAuthApplicationCleanupException({
        message:
          'a member signed in, a role changed or an automation was created meanwhile',
        code: 'APPLICATION_IN_USE',
      });
    }
  }

  private async findUnreachableApplicationsInWorkspace(
    workspaceId: string,
  ): Promise<ApplicationEntity[]> {
    const applications = (
      await this.applicationRepository.find(workspaceId, {
        where: { sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY },
        relations: { applicationRegistration: true },
      })
    ).filter((application) =>
      isDuplicableOAuthApplication({
        application,
        applicationRegistration: application.applicationRegistration,
      }),
    );

    if (!isNonEmptyArray(applications)) {
      return [];
    }

    const authorizations = await this.applicationAuthorizationRepository.find({
      select: { applicationId: true, lastUsedAt: true, revokedAt: true },
      where: { applicationId: In(applications.map(({ id }) => id)) },
    });
    const refreshTokenCutoff = this.getRefreshTokenCutoff();

    return applications.filter(({ id, createdAt }) =>
      isOAuthApplicationUnreachable({
        applicationCreatedAt: createdAt,
        authorizations: authorizations.filter(
          ({ applicationId }) => applicationId === id,
        ),
        refreshTokenCutoff,
      }),
    );
  }

  // The client may keep its id and sign in again, which would bring it back without the restriction
  private async findApplicationIdsRestrictedByRole({
    entityManager,
    applicationIds,
    workspaceId,
  }: {
    entityManager: EntityManager;
    applicationIds: string[];
    workspaceId: string;
  }): Promise<Set<string>> {
    const authorizedApplicationId = In(applicationIds);
    const roleApplications = await entityManager.find(RoleApplicationEntity, {
      where: [
        { workspaceId, authorizedApplicationId, canAccessApplication: false },
        {
          workspaceId,
          authorizedApplicationId,
          canAccessAllPermissionFlags: false,
        },
      ],
    });

    const ownRoles = await findApplicationsOwnRoles({
      entityManager,
      applicationIds,
    });

    return new Set([
      ...roleApplications.map(
        (roleApplication) => roleApplication.authorizedApplicationId,
      ),
      ...ownRoles
        .filter(({ isLimited }) => isLimited)
        .map(({ applicationId }) => applicationId),
    ]);
  }

  // Refresh tokens issued before the table existed only get a row once used
  private async assertAuthorizationsCoverEveryRefreshTokenOrThrow(): Promise<void> {
    const tableCreation = await this.upgradeMigrationRepository.findOne({
      where: {
        name: buildCreateAuthorizationTableCommandName(),
        status: 'completed',
        workspaceId: IsNull(),
      },
      order: { createdAt: 'ASC' },
    });

    if (
      !isDefined(tableCreation) ||
      tableCreation.createdAt >= this.getRefreshTokenCutoff()
    ) {
      throw new OAuthApplicationCleanupException({
        message:
          'Application authorizations have not been recorded for a full refresh token lifetime yet, so unused applications cannot be told apart. Run this command later.',
        code: 'AUTHORIZATIONS_RECORDED_TOO_RECENTLY',
      });
    }
  }

  private getRefreshTokenCutoff(): Date {
    return new Date(
      Date.now() -
        ms(
          this.twentyConfigService.get('APPLICATION_REFRESH_TOKEN_EXPIRES_IN'),
        ),
    );
  }
}
