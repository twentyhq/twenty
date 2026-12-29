import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildOAuthClientLogoUrl } from 'src/engine/core-modules/application/application-oauth/verified-oauth-client/utils/build-oauth-client-logo-url.util';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';

@Command({
  name: 'workspace:backfill-oauth-application-logos',
  description:
    'Save the logo of the OAuth applications created before sign-in saved it',
})
export class BackfillOAuthApplicationLogosCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    @InjectWorkspaceScopedRepository(ApplicationEntity)
    private readonly applicationRepository: WorkspaceScopedRepository<ApplicationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly domainServerConfigService: DomainServerConfigService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const applications = await this.applicationRepository.find(workspaceId, {
      where: { sourceType: ApplicationRegistrationSourceType.OAUTH_ONLY },
      relations: { applicationRegistration: true },
    });
    const frontBaseUrl = this.domainServerConfigService.getBaseUrl().toString();

    for (const { id, name, logo, applicationRegistration } of applications) {
      if (
        !isDefined(applicationRegistration) ||
        !isOAuthOnlyApplication(applicationRegistration)
      ) {
        continue;
      }

      const logoUrl = buildOAuthClientLogoUrl({
        registration: applicationRegistration,
        frontBaseUrl,
      });

      if (!isDefined(logoUrl) || logoUrl === logo) {
        continue;
      }

      if (!options.dryRun) {
        await this.applicationService.update(id, {
          workspaceId,
          logo: logoUrl,
        });
      }

      this.logger.log(
        `${options.dryRun ? '[DRY RUN] Would save' : 'Saved'} ${logoUrl} for "${name}" (${id}) on workspace ${workspaceId}`,
      );
    }
  }
}
