import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';

import ms from 'ms';
import { Command } from 'nest-commander';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { DataSource, In, IsNull, Repository } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import {
  type RunOnWorkspaceArgs,
  type WorkspaceCommandOptions,
} from 'src/database/commands/command-runners/workspace.command-runner';
import { findReferencedApplicationIds } from 'src/database/commands/oauth-application-cleanup/utils/find-referenced-application-ids.util';
import { isDuplicableOAuthApplication } from 'src/database/commands/oauth-application-cleanup/utils/is-duplicable-oauth-application.util';
import { isOAuthApplicationUnreachable } from 'src/database/commands/oauth-application-cleanup/utils/is-oauth-application-unreachable.util';
import { ApplicationAuthorizationEntity } from 'src/engine/core-modules/application/application-authorization/application-authorization.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { UpgradeMigrationEntity } from 'src/engine/core-modules/upgrade/upgrade-migration.entity';
import { RoleApplicationEntity } from 'src/engine/metadata-modules/role-application/role-application.entity';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

const CREATE_AUTHORIZATION_TABLE_COMMAND_NAME =
  '2.27.0_CreateApplicationAuthorizationCoreTableFastInstanceCommand_1785681272278';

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
    @InjectWorkspaceScopedRepository(RoleApplicationEntity)
    private readonly roleApplicationRepository: WorkspaceScopedRepository<RoleApplicationEntity>,
    @InjectRepository(UpgradeMigrationEntity)
    private readonly upgradeMigrationRepository: Repository<UpgradeMigrationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly twentyConfigService: TwentyConfigService,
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
    const [referencedApplicationIds, restrictedApplicationIds] =
      await Promise.all([
        findReferencedApplicationIds({
          dataSource: this.coreDataSource,
          applicationIds,
          workspaceId,
        }),
        this.findApplicationIdsRestrictedByRole({
          applicationIds,
          workspaceId,
        }),
      ]);

    for (const { id, name, universalIdentifier } of applications) {
      const label = `"${name}" (${id}) on workspace ${workspaceId}`;

      if (referencedApplicationIds.has(id)) {
        this.logger.log(`Kept ${label}: other data belongs to it`);
        continue;
      }

      if (restrictedApplicationIds.has(id)) {
        this.logger.log(`Kept ${label}: a role blocks or limits it`);
        continue;
      }

      if (options.dryRun) {
        this.logger.log(`[DRY RUN] Would delete ${label}`);
        continue;
      }

      await this.applicationService.delete(universalIdentifier, workspaceId);
      this.logger.log(`Deleted ${label}`);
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
    applicationIds,
    workspaceId,
  }: {
    applicationIds: string[];
    workspaceId: string;
  }): Promise<Set<string>> {
    const authorizedApplicationId = In(applicationIds);
    const roleApplications = await this.roleApplicationRepository.find(
      workspaceId,
      {
        where: [
          { authorizedApplicationId, canAccessApplication: false },
          { authorizedApplicationId, canAccessAllPermissionFlags: false },
        ],
      },
    );

    return new Set(
      roleApplications.map(
        (roleApplication) => roleApplication.authorizedApplicationId,
      ),
    );
  }

  // Refresh tokens issued before the table existed only get a row once used
  private async assertAuthorizationsCoverEveryRefreshTokenOrThrow(): Promise<void> {
    const tableCreation = await this.upgradeMigrationRepository.findOne({
      where: {
        name: CREATE_AUTHORIZATION_TABLE_COMMAND_NAME,
        status: 'completed',
        workspaceId: IsNull(),
      },
      order: { createdAt: 'ASC' },
    });

    if (
      !isDefined(tableCreation) ||
      tableCreation.createdAt >= this.getRefreshTokenCutoff()
    ) {
      throw new Error(
        'Application authorizations have not been recorded for a full refresh token lifetime yet, so unused applications cannot be told apart. Run this command later.',
      );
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
