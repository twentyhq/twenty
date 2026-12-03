import { Test } from '@nestjs/testing';
import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { UpdateWorkflowBuildingSkillDraftEmailStepCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796274076238-update-workflow-building-skill-draft-email-step.command';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { STANDARD_SKILL } from 'src/engine/workspace-manager/twenty-standard-application/constants/standard-skill.constant';
import { computeTwentyStandardApplicationAllFlatEntityMaps } from 'src/engine/workspace-manager/twenty-standard-application/utils/twenty-standard-application-all-flat-entity-maps.constant';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

const WORKSPACE_ID = '20202020-0000-0000-0000-000000000001';
const STANDARD_APPLICATION_ID = '20202020-0000-0000-0000-0000000000a1';
const WORKFLOW_BUILDING_UNIVERSAL_IDENTIFIER =
  STANDARD_SKILL['workflow-building'].universalIdentifier;
const DATA_MANIPULATION_UNIVERSAL_IDENTIFIER =
  STANDARD_SKILL['data-manipulation'].universalIdentifier;

type ExistingSkill = {
  id: string;
  universalIdentifier: string;
  applicationId: string;
  workspaceId: string;
  content: string;
  isActive: boolean;
  overrides: { content: string } | null;
};

const buildExistingSkill = ({
  universalIdentifier = WORKFLOW_BUILDING_UNIVERSAL_IDENTIFIER,
  content = '- **Steps**: CREATE_RECORD, SEND_EMAIL, CODE',
  isActive = true,
  overrides = null,
}: Partial<ExistingSkill> = {}): ExistingSkill => ({
  id: `id-${universalIdentifier}`,
  universalIdentifier,
  applicationId: STANDARD_APPLICATION_ID,
  workspaceId: WORKSPACE_ID,
  content,
  isActive,
  overrides,
});

const getStandardWorkflowBuildingContent = () =>
  computeTwentyStandardApplicationAllFlatEntityMaps({
    now: new Date().toISOString(),
    workspaceId: WORKSPACE_ID,
    twentyStandardApplicationId: STANDARD_APPLICATION_ID,
  }).allFlatEntityMaps.flatSkillMaps.byUniversalIdentifier[
    WORKFLOW_BUILDING_UNIVERSAL_IDENTIFIER
  ]?.content;

const runCommand = async ({
  existingSkills,
  dryRun = false,
}: {
  existingSkills: ExistingSkill[];
  dryRun?: boolean;
}) => {
  const validateBuildAndRunLegacyWorkspaceMigration = jest
    .fn()
    .mockResolvedValue({ status: 'success' });

  const module = await Test.createTestingModule({
    providers: [
      UpdateWorkflowBuildingSkillDraftEmailStepCommand,
      { provide: WorkspaceIteratorService, useValue: {} },
      {
        provide: WorkspaceMigrationValidateBuildAndRunService,
        useValue: { validateBuildAndRunLegacyWorkspaceMigration },
      },
      {
        provide: WorkspaceCacheService,
        useValue: {
          getOrRecompute: jest.fn().mockResolvedValue({
            flatSkillMaps: {
              byUniversalIdentifier: Object.fromEntries(
                existingSkills.map((skill) => [
                  skill.universalIdentifier,
                  skill,
                ]),
              ),
            },
          }),
        },
      },
    ],
  }).compile();
  const command = module.get(UpdateWorkflowBuildingSkillDraftEmailStepCommand);

  await command.runOnWorkspace({
    workspaceId: WORKSPACE_ID,
    options: { dryRun },
  } as Parameters<typeof command.runOnWorkspace>[0]);

  const [migrationArgs] =
    validateBuildAndRunLegacyWorkspaceMigration.mock.calls[0] ?? [];

  return {
    validateBuildAndRunLegacyWorkspaceMigration,
    migrationArgs,
    skillOperation: migrationArgs?.allFlatEntityOperationByMetadataName.skill,
  };
};

describe('UpdateWorkflowBuildingSkillDraftEmailStepCommand', () => {
  it('documents the DRAFT_EMAIL step in the standard workflow-building skill', () => {
    const standardContent = getStandardWorkflowBuildingContent();

    expect(standardContent).toContain('SEND_EMAIL, DRAFT_EMAIL,');
    expect(standardContent).toContain('## DRAFT_EMAIL Steps');
    expect(standardContent).toContain('find_connected_accounts');
  });

  it('replaces only the content of a stale workflow-building skill', async () => {
    const { skillOperation } = await runCommand({
      existingSkills: [
        buildExistingSkill({
          isActive: false,
          overrides: { content: 'edited by the workspace' },
        }),
        buildExistingSkill({
          universalIdentifier: DATA_MANIPULATION_UNIVERSAL_IDENTIFIER,
        }),
      ],
    });

    expect(skillOperation).toEqual({
      flatEntityToCreate: [],
      flatEntityToDelete: [],
      flatEntityToUpdate: [
        {
          ...buildExistingSkill({
            isActive: false,
            overrides: { content: 'edited by the workspace' },
          }),
          content: getStandardWorkflowBuildingContent(),
        },
      ],
    });
  });

  it('applies the migration as the twenty standard application', async () => {
    const { migrationArgs } = await runCommand({
      existingSkills: [buildExistingSkill()],
    });

    expect(migrationArgs).toMatchObject({
      workspaceId: WORKSPACE_ID,
      isSystemBuild: true,
      applicationUniversalIdentifier:
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    });
  });

  it('queues no migration when the content is already current', async () => {
    const { validateBuildAndRunLegacyWorkspaceMigration } = await runCommand({
      existingSkills: [
        buildExistingSkill({ content: getStandardWorkflowBuildingContent() }),
      ],
    });

    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('queues no migration when the workspace has no workflow-building skill', async () => {
    const { validateBuildAndRunLegacyWorkspaceMigration } = await runCommand({
      existingSkills: [],
    });

    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('queues no migration on a dry run', async () => {
    const { validateBuildAndRunLegacyWorkspaceMigration } = await runCommand({
      existingSkills: [buildExistingSkill()],
      dryRun: true,
    });

    expect(validateBuildAndRunLegacyWorkspaceMigration).not.toHaveBeenCalled();
  });

  it('fails the workspace when the migration is rejected', async () => {
    const module = await Test.createTestingModule({
      providers: [
        UpdateWorkflowBuildingSkillDraftEmailStepCommand,
        { provide: WorkspaceIteratorService, useValue: {} },
        {
          provide: WorkspaceMigrationValidateBuildAndRunService,
          useValue: {
            validateBuildAndRunLegacyWorkspaceMigration: jest
              .fn()
              .mockResolvedValue({ status: 'fail', report: {} }),
          },
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn().mockResolvedValue({
              flatSkillMaps: {
                byUniversalIdentifier: {
                  [WORKFLOW_BUILDING_UNIVERSAL_IDENTIFIER]:
                    buildExistingSkill(),
                },
              },
            }),
          },
        },
      ],
    }).compile();
    const command = module.get(
      UpdateWorkflowBuildingSkillDraftEmailStepCommand,
    );

    await expect(
      command.runOnWorkspace({
        workspaceId: WORKSPACE_ID,
        options: {},
      } as Parameters<typeof command.runOnWorkspace>[0]),
    ).rejects.toThrow(
      `Failed to update the workflow-building skill for workspace ${WORKSPACE_ID}`,
    );
  });
});
