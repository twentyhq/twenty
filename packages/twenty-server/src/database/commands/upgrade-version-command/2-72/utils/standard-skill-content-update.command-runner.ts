import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { type WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildStandardSkillContentUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-standard-skill-content-updates.util';
import { computeStandardSkillContentByUniversalIdentifierOrThrow } from 'src/database/commands/upgrade-version-command/2-72/utils/compute-standard-skill-content-by-universal-identifier-or-throw.util';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

export abstract class StandardSkillContentUpdateCommandRunner extends ProvisionedWorkspaceCommandRunner {
  protected abstract readonly updatedSkillUniversalIdentifiers: string[];

  private cachedStandardContentByUniversalIdentifier:
    | Record<string, string>
    | undefined;

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    protected readonly workspaceCacheService: WorkspaceCacheService,
    protected readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const { flatSkillMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatSkillMaps'],
    );

    const anyStandardSkill = this.updatedSkillUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatSkillMaps.byUniversalIdentifier[universalIdentifier],
      )
      .find(isDefined);

    if (!isDefined(anyStandardSkill)) {
      return;
    }

    const flatSkillsToUpdate = buildStandardSkillContentUpdates({
      existingFlatSkillMaps: flatSkillMaps,
      standardContentByUniversalIdentifier:
        this.getStandardContentByUniversalIdentifier(anyStandardSkill),
    });

    if (flatSkillsToUpdate.length === 0) {
      return;
    }

    const updatedSkillNames = flatSkillsToUpdate
      .map((flatSkill) => flatSkill.name)
      .join(', ');

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating ${updatedSkillNames}`,
    );

    if (options.dryRun) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        {
          shouldDeferActions: false,
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
          allFlatEntityOperationByMetadataName: {
            skill: {
              flatEntityToCreate: [],
              flatEntityToDelete: [],
              flatEntityToUpdate: flatSkillsToUpdate,
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to update ${updatedSkillNames} for workspace ${workspaceId}`,
      );
    }
  }

  private getStandardContentByUniversalIdentifier(
    existingSkill: Pick<FlatSkill, 'workspaceId' | 'applicationId'>,
  ): Record<string, string> {
    this.cachedStandardContentByUniversalIdentifier ??=
      computeStandardSkillContentByUniversalIdentifierOrThrow({
        universalIdentifiers: this.updatedSkillUniversalIdentifiers,
        existingSkill,
      });

    return this.cachedStandardContentByUniversalIdentifier;
  }
}
