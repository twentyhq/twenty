import { Command } from 'nest-commander';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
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

const ROLES_SKILL_UNIVERSAL_IDENTIFIER = STANDARD_SKILL.roles.universalIdentifier;

@RegisteredWorkspaceCommand('2.72.0', 1796810082936)
@Command({
  name: 'upgrade:2-72:update-roles-skill-access-model',
  description:
    'Update the standard roles skill to explain how roles, permissions and record sharing combine, and to cover the field, flag and sharing tools',
})
export class UpdateRolesSkillAccessModelCommand extends ProvisionedWorkspaceCommandRunner {
  private cachedStandardSkill: Pick<FlatSkill, 'content' | 'description'> | undefined;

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
        ROLES_SKILL_UNIVERSAL_IDENTIFIER
      ];

    if (!isDefined(existingSkill)) {
      return;
    }

    const { content, description } =
      this.getStandardSkillOrThrow(existingSkill);

    if (
      existingSkill.content === content &&
      existingSkill.description === description
    ) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: updating the roles skill`,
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
              flatEntityToUpdate: [
                { ...existingSkill, content, description },
              ],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        `Failed to update the roles skill for workspace ${workspaceId}`,
      );
    }
  }

  private getStandardSkillOrThrow(
    existingSkill: Pick<FlatSkill, 'workspaceId' | 'applicationId'>,
  ): Pick<FlatSkill, 'content' | 'description'> {
    if (isDefined(this.cachedStandardSkill)) {
      return this.cachedStandardSkill;
    }

    const standardSkill = computeTwentyStandardApplicationAllFlatEntityMaps({
      now: new Date().toISOString(),
      workspaceId: existingSkill.workspaceId,
      twentyStandardApplicationId: existingSkill.applicationId,
    }).allFlatEntityMaps.flatSkillMaps.byUniversalIdentifier[
      ROLES_SKILL_UNIVERSAL_IDENTIFIER
    ];

    if (!isDefined(standardSkill)) {
      throw new SkillException(
        'The roles skill is missing from the standard application definition',
        SkillExceptionCode.SKILL_NOT_FOUND,
      );
    }

    this.cachedStandardSkill = {
      content: standardSkill.content,
      description: standardSkill.description,
    };

    return this.cachedStandardSkill;
  }
}
