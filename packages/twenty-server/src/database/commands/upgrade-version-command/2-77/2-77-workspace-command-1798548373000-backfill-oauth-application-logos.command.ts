import groupBy from 'lodash.groupby';
import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { In } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { findOAuthClientLogoPath } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/find-oauth-client-logo-path.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@RegisteredWorkspaceCommand('2.77.0', 1798548373000)
@Command({
  name: 'upgrade:2-77:backfill-oauth-application-logos',
  description:
    'Save the logo of the OAuth applications created before sign-in saved it',
})
export class BackfillOAuthApplicationLogosCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const applications = await this.applicationRepository.find(workspaceId, {
      where: {
        sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        applicationRegistration: {
          sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY,
        },
      },
      relations: { applicationRegistration: true },
    });

    const logoUpdates = applications.flatMap(
      ({ id, logo, applicationRegistration }) => {
        const logoPath = isDefined(applicationRegistration)
          ? findOAuthClientLogoPath(applicationRegistration)
          : null;

        return isDefined(logoPath) && logoPath !== logo
          ? [{ id, logoPath }]
          : [];
      },
    );

    if (logoUpdates.length === 0) {
      return;
    }

    if (!options.dryRun) {
      const logoUpdatesByLogoPath = groupBy(logoUpdates, 'logoPath');

      for (const [logoPath, updates] of Object.entries(
        logoUpdatesByLogoPath,
      )) {
        await this.applicationRepository.update(
          workspaceId,
          { id: In(updates.map(({ id }) => id)) },
          { logo: logoPath },
        );
      }

      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] Would save' : 'Saved'} the logo of ${logoUpdates.length} OAuth application(s) on workspace ${workspaceId}`,
    );
  }
}
