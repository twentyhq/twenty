import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildStandardSkillContentUpdate } from 'src/database/commands/upgrade-version-command/2-67/utils/build-standard-skill-content-update.util';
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

const WORKFLOW_BUILDING_SKILL_UNIVERSAL_IDENTIFIER =
  STANDARD_SKILL['workflow-building'].universalIdentifier;

@RegisteredWorkspaceCommand('2.67.0', 1796299882604)
@Command({
  name: 'upgrade:2-67:update-workflow-building-skill-draft-email-step',
  description:
    'Update the standard workflow-building skill so it documents the DRAFT_EMAIL step',
})
export class UpdateWorkflowBuildingSkillDraftEmailStepCommand extends ProvisionedWorkspaceCommandRunner {
  // Same for every workspace, and building the standard definition is too slow to repeat ~6k times
  private cachedStandardContent: string | undefined;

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

    const existingSkill =
      flatSkillMaps.byUniversalIdentifier[
        WORKFLOW_BUILDING_SKILL_UNIVERSAL_IDENTIFIER
      ];

    if (!isDefined(existingSkill)) {
      return;
    }

    const skillToUpdate = buildStandardSkillContentUpdate({
      skill: existingSkill,
      standardContent: this.getStandardContentOrThrow(existingSkill),
    });

    if (!isDefined(skillToUpdate)) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating the workflow-building skill content`,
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
              flatEntityToUpdate: [skillToUpdate],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to update the workflow-building skill for workspace ${workspaceId}`,
      );
    }
  }

  private getStandardContentOrThrow(existingSkill: FlatSkill): string {
    if (isDefined(this.cachedStandardContent)) {
      return this.cachedStandardContent;
    }

    const standardContent = computeTwentyStandardApplicationAllFlatEntityMaps({
      now: new Date().toISOString(),
      workspaceId: existingSkill.workspaceId,
      twentyStandardApplicationId: existingSkill.applicationId,
    }).allFlatEntityMaps.flatSkillMaps.byUniversalIdentifier[
      WORKFLOW_BUILDING_SKILL_UNIVERSAL_IDENTIFIER
    ]?.content;

    if (!isDefined(standardContent)) {
      throw new SkillException(
        'The workflow-building skill is missing from the standard application definition',
        SkillExceptionCode.SKILL_NOT_FOUND,
      );
    }

    this.cachedStandardContent = standardContent;

    return standardContent;
  }
}
