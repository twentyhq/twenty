import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildStandardSkillContentUpdates } from 'src/database/commands/upgrade-version-command/2-72/utils/build-standard-skill-content-updates.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import {
  SkillException,
  SkillExceptionCode,
} from 'src/engine/metadata-modules/skill/skill.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const UPDATED_SKILL_UNIVERSAL_IDENTIFIERS = [
  STANDARD_SKILL['view-building'].universalIdentifier,
  STANDARD_SKILL['dashboard-building'].universalIdentifier,
];

@RegisteredWorkspaceCommand('2.72.0', 1796822571632)
@Command({
  name: 'upgrade:2-72:update-view-and-dashboard-building-skills-tool-arguments',
  description:
    'Update the standard view-building and dashboard-building skills to the renamed tool arguments',
})
export class UpdateViewAndDashboardBuildingSkillsToolArgumentsCommand extends ProvisionedWorkspaceCommandRunner {
  private cachedStandardContentByUniversalIdentifier:
    | Record<string, string>
    | undefined;

  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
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

    const anyStandardSkill = UPDATED_SKILL_UNIVERSAL_IDENTIFIERS.map(
      (universalIdentifier) =>
        flatSkillMaps.byUniversalIdentifier[universalIdentifier],
    ).find(isDefined);

    if (!isDefined(anyStandardSkill)) {
      return;
    }

    const flatSkillsToUpdate = buildStandardSkillContentUpdates({
      existingFlatSkillMaps: flatSkillMaps,
      standardContentByUniversalIdentifier:
        this.getStandardContentByUniversalIdentifierOrThrow(anyStandardSkill),
    });

    if (flatSkillsToUpdate.length === 0) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating ${flatSkillsToUpdate.map((flatSkill) => flatSkill.name).join(', ')}`,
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
        `Failed to update the view-building and dashboard-building skills for workspace ${workspaceId}`,
      );
    }
  }

  private getStandardContentByUniversalIdentifierOrThrow(
    existingSkill: Pick<FlatSkill, 'workspaceId' | 'applicationId'>,
  ): Record<string, string> {
    if (isDefined(this.cachedStandardContentByUniversalIdentifier)) {
      return this.cachedStandardContentByUniversalIdentifier;
    }

    const standardFlatSkillMaps =
      computeTwentyStandardApplicationAllFlatEntityMaps({
        now: new Date().toISOString(),
        workspaceId: existingSkill.workspaceId,
        twentyStandardApplicationId: existingSkill.applicationId,
      }).allFlatEntityMaps.flatSkillMaps;

    const standardContentByUniversalIdentifier = Object.fromEntries(
      UPDATED_SKILL_UNIVERSAL_IDENTIFIERS.map((universalIdentifier) => {
        const standardContent =
          standardFlatSkillMaps.byUniversalIdentifier[universalIdentifier]
            ?.content;

        if (!isDefined(standardContent)) {
          throw new SkillException(
            `Standard skill ${universalIdentifier} is missing from the standard application definition`,
            SkillExceptionCode.SKILL_NOT_FOUND,
          );
        }

        return [universalIdentifier, standardContent];
      }),
    );

    this.cachedStandardContentByUniversalIdentifier =
      standardContentByUniversalIdentifier;

    return standardContentByUniversalIdentifier;
  }
}
